import { createShapeId, TLShapeId, toRichText } from 'tldraw'
import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const CreateClusterFrameAction = z
	.object({
		_type: z.literal('createClusterFrame'),
		title: z.string().describe('Title/label for the cluster'),
		shapeIds: z.array(z.string()).describe('IDs of shapes to include in the cluster'),
		color: z
			.enum(['black', 'grey', 'blue', 'red', 'green', 'orange', 'yellow', 'violet'])
			.optional()
			.default('grey')
			.describe('Color of the frame'),
		padding: z.number().optional().default(20).describe('Padding around the shapes'),
	})
	.meta({
		title: 'Create Cluster Frame',
		description: 'Group related shapes together within a labeled frame.',
	})

type CreateClusterFrameAction = z.infer<typeof CreateClusterFrameAction>

export class CreateClusterFrameActionUtil extends AgentActionUtil<CreateClusterFrameAction> {
	static override type = 'createClusterFrame' as const

	override getSchema() {
		return CreateClusterFrameAction
	}

	override getInfo(action: Streaming<CreateClusterFrameAction>) {
		const description = action.complete
			? `Created cluster: ${action.title}`
			: `Creating cluster: ${action.title}`
		return {
			icon: 'group' as const,
			description,
		}
	}

	override sanitizeAction(action: Streaming<CreateClusterFrameAction>, helpers: AgentHelpers) {
		if (!action.complete) return action

		// Ensure all shape IDs exist
		action.shapeIds = action.shapeIds
			.map((id) => helpers.ensureShapeIdExists(id))
			.filter((id) => id !== null) as string[]

		// If no valid shapes, cancel the action
		if (action.shapeIds.length === 0) return null

		return action
	}

	override applyAction(action: Streaming<CreateClusterFrameAction>, _helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return
		const { editor } = this.agent

		const shapes = action.shapeIds.map((id) => editor.getShape(id as TLShapeId)).filter(Boolean)

		if (shapes.length === 0) return

		// Calculate bounds of all shapes
		const bounds = shapes.map((shape) => editor.getShapePageBounds(shape!)).filter(Boolean)

		if (bounds.length === 0) return

		let minX = Infinity
		let minY = Infinity
		let maxX = -Infinity
		let maxY = -Infinity

		bounds.forEach((bound) => {
			if (bound) {
				minX = Math.min(minX, bound.x)
				minY = Math.min(minY, bound.y)
				maxX = Math.max(maxX, bound.maxX)
				maxY = Math.max(maxY, bound.maxY)
			}
		})

		const padding = action.padding || 20
		const frameX = minX - padding
		const frameY = minY - padding - 30 // Extra space for title
		const frameW = maxX - minX + padding * 2
		const frameH = maxY - minY + padding * 2 + 30

		const frameId = createShapeId()
		const titleId = createShapeId()

		// Create the frame
		editor.createShape({
			id: frameId,
			type: 'frame',
			x: frameX,
			y: frameY,
			props: {
				w: frameW,
				h: frameH,
				name: action.title,
			},
		})

		// Create the title text
		editor.createShape({
			id: titleId,
			type: 'text',
			x: frameX + 10,
			y: frameY + 5,
			props: {
				text: action.title,
				size: 'l',
				font: 'sans',
				color: action.color || 'grey',
				autoSize: true,
				richText: toRichText(action.title),
			},
		})

		// Move shapes into the frame
		editor.reparentShapes(
			action.shapeIds as TLShapeId[],
			frameId
		)
	}
}
