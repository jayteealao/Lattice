import { createShapeId, TLShapeId, toRichText } from 'tldraw'
import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const CreateIdeaNodeAction = z
	.object({
		_type: z.literal('createIdeaNode'),
		title: z.string().describe('Short title/label for the idea'),
		detail: z.string().optional().describe('Optional detailed description'),
		x: z.number().describe('X position'),
		y: z.number().describe('Y position'),
		color: z
			.enum(['black', 'grey', 'blue', 'red', 'green', 'orange', 'yellow', 'violet', 'light-blue', 'light-red'])
			.optional()
			.default('light-blue')
			.describe('Color of the node'),
		size: z.enum(['small', 'medium', 'large']).optional().default('medium').describe('Size of the node'),
	})
	.meta({
		title: 'Create Idea Node',
		description: 'Create a standardized idea node with a title and optional details.',
	})

type CreateIdeaNodeAction = z.infer<typeof CreateIdeaNodeAction>

export class CreateIdeaNodeActionUtil extends AgentActionUtil<CreateIdeaNodeAction> {
	static override type = 'createIdeaNode' as const

	override getSchema() {
		return CreateIdeaNodeAction
	}

	override getInfo(action: Streaming<CreateIdeaNodeAction>) {
		const description = action.complete
			? `Created idea: ${action.title}`
			: `Creating idea: ${action.title}`
		return {
			icon: 'light-bulb' as const,
			description,
		}
	}

	override applyAction(action: Streaming<CreateIdeaNodeAction>, helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return
		const { editor } = this.agent

		const position = helpers.removeOffsetFromVec({ x: action.x, y: action.y })

		const sizes = {
			small: { w: 150, h: 80 },
			medium: { w: 200, h: 100 },
			large: { w: 300, h: 150 },
		}

		const { w, h } = sizes[action.size || 'medium']

		const nodeId = createShapeId()
		const titleId = createShapeId()
		const detailId = action.detail ? createShapeId() : null

		// Create the node container (geo shape)
		editor.createShape({
			id: nodeId,
			type: 'geo',
			x: position.x,
			y: position.y,
			props: {
				w,
				h,
				geo: 'rectangle',
				color: action.color || 'light-blue',
				fill: 'semi',
				dash: 'solid',
				size: 's',
				richText: toRichText(''),
			},
			meta: {
				ideaNode: true,
				title: action.title,
			},
		})

		// Create the title
		editor.createShape({
			id: titleId,
			type: 'text',
			x: position.x + 10,
			y: position.y + 10,
			props: {
				text: action.title,
				size: 'm',
				font: 'sans',
				color: 'black',
				w: w - 20,
				autoSize: false,
				richText: toRichText(action.title),
			},
			parentId: nodeId,
		})

		// Create the detail if provided
		if (action.detail && detailId) {
			editor.createShape({
				id: detailId,
				type: 'text',
				x: position.x + 10,
				y: position.y + 40,
				props: {
					text: action.detail,
					size: 's',
					font: 'sans',
					color: 'grey',
					w: w - 20,
					autoSize: false,
					richText: toRichText(action.detail),
				},
				parentId: nodeId,
			})
		}

		// Store the node ID in agent meta for later connections
		if (!this.agent.meta.ideaNodes) {
			this.agent.meta.ideaNodes = []
		}
		this.agent.meta.ideaNodes.push({
			id: nodeId,
			title: action.title,
		})
	}
}
