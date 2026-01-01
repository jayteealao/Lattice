import { createShapeId, TLShapeId, toRichText } from 'tldraw'
import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const SourceCardData = z.object({
	url: z.string().url(),
	title: z.string(),
	snippet: z.string().optional(),
	description: z.string().optional(),
	image: z.string().optional(),
})

const AddSourceCardsAction = z
	.object({
		_type: z.literal('addSourceCards'),
		intent: z.string().describe('What the source cards are for'),
		sources: z.array(SourceCardData).describe('The source cards to add'),
		x: z.number().optional().describe('X position to start placing cards'),
		y: z.number().optional().describe('Y position to start placing cards'),
		attachToShapeId: z.string().optional().describe('Optional shape ID to attach cards near'),
	})
	.meta({
		title: 'Add Source Cards',
		description: 'Add source cards to the canvas with URLs, titles, and descriptions.',
	})

type AddSourceCardsAction = z.infer<typeof AddSourceCardsAction>
type SourceCardData = z.infer<typeof SourceCardData>

export class AddSourceCardsActionUtil extends AgentActionUtil<AddSourceCardsAction> {
	static override type = 'addSourceCards' as const

	override getSchema() {
		return AddSourceCardsAction
	}

	override getInfo(action: Streaming<AddSourceCardsAction>) {
		const count = action.sources?.length || 0
		const description = action.complete
			? `Added ${count} source card${count !== 1 ? 's' : ''}`
			: `Adding ${count} source card${count !== 1 ? 's' : ''}`
		return {
			icon: 'external-link' as const,
			description,
		}
	}

	override sanitizeAction(action: Streaming<AddSourceCardsAction>, helpers: AgentHelpers) {
		if (!action.complete) return action

		// Validate and sanitize attachToShapeId if provided
		if (action.attachToShapeId) {
			action.attachToShapeId = helpers.ensureShapeIdExists(action.attachToShapeId)
		}

		return action
	}

	override applyAction(action: Streaming<AddSourceCardsAction>, helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return
		const { editor } = this.agent

		const sources = action.sources || []
		if (sources.length === 0) return

		// Determine starting position
		let startX = action.x || 0
		let startY = action.y || 0

		// If attaching to a shape, place near that shape
		if (action.attachToShapeId) {
			const shape = editor.getShape(action.attachToShapeId as TLShapeId)
			if (shape) {
				const bounds = editor.getShapePageBounds(shape)
				if (bounds) {
					startX = bounds.maxX + 50
					startY = bounds.y
				}
			}
		}

		// Remove offset for positioning
		const startPos = helpers.removeOffsetFromVec({ x: startX, y: startY })

		const CARD_WIDTH = 300
		const CARD_HEIGHT = 180
		const CARD_SPACING = 20
		const CARDS_PER_ROW = 3

		const createdShapeIds: TLShapeId[] = []

		sources.forEach((source, index) => {
			const row = Math.floor(index / CARDS_PER_ROW)
			const col = index % CARDS_PER_ROW

			const cardX = startPos.x + col * (CARD_WIDTH + CARD_SPACING)
			const cardY = startPos.y + row * (CARD_HEIGHT + CARD_SPACING)

			// Create source card as a frame with content inside
			const cardId = createShapeId()
			const titleId = createShapeId()
			const descriptionId = createShapeId()
			const urlId = createShapeId()

			// Create the card frame (using geo shape as a card)
			editor.createShape({
				id: cardId,
				type: 'geo',
				x: cardX,
				y: cardY,
				props: {
					w: CARD_WIDTH,
					h: CARD_HEIGHT,
					geo: 'rectangle',
					color: 'light-blue',
					fill: 'semi',
					dash: 'solid',
					size: 's',
					url: source.url,
					richText: toRichText(''),
				},
			})

			// Add title
			editor.createShape({
				id: titleId,
				type: 'text',
				x: cardX + 10,
				y: cardY + 10,
				props: {
					text: source.title.slice(0, 60) + (source.title.length > 60 ? '...' : ''),
					size: 'm',
					font: 'sans',
					color: 'black',
					w: CARD_WIDTH - 20,
					autoSize: false,
					scale: 1,
					richText: toRichText(source.title.slice(0, 60) + (source.title.length > 60 ? '...' : '')),
				},
			})

			// Add description/snippet
			const description = source.description || source.snippet || ''
			if (description) {
				editor.createShape({
					id: descriptionId,
					type: 'text',
					x: cardX + 10,
					y: cardY + 50,
					props: {
						text: description.slice(0, 150) + (description.length > 150 ? '...' : ''),
						size: 's',
						font: 'sans',
						color: 'grey',
						w: CARD_WIDTH - 20,
						autoSize: false,
						scale: 1,
						richText: toRichText(
							description.slice(0, 150) + (description.length > 150 ? '...' : '')
						),
					},
				})
			}

			// Add URL at bottom
			const displayUrl = new URL(source.url).hostname
			editor.createShape({
				id: urlId,
				type: 'text',
				x: cardX + 10,
				y: cardY + CARD_HEIGHT - 30,
				props: {
					text: displayUrl,
					size: 'xs',
					font: 'mono',
					color: 'blue',
					w: CARD_WIDTH - 20,
					autoSize: false,
					scale: 1,
					richText: toRichText(displayUrl),
				},
			})

			createdShapeIds.push(cardId, titleId, descriptionId, urlId)
		})

		// Select all created shapes
		editor.select(...createdShapeIds)
	}
}
