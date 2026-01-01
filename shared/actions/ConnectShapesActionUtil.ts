import { createBindingId, createShapeId, TLShapeId, toRichText } from 'tldraw'
import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const ConnectShapesAction = z
	.object({
		_type: z.literal('connectShapes'),
		fromShapeId: z.string().describe('ID of the shape to connect from'),
		toShapeId: z.string().describe('ID of the shape to connect to'),
		label: z.string().optional().describe('Label for the connection (e.g., "causes", "supports", "contrasts")'),
		style: z
			.enum(['solid', 'dashed', 'dotted'])
			.optional()
			.default('solid')
			.describe('Style of the arrow line'),
		color: z
			.enum(['black', 'grey', 'blue', 'red', 'green', 'orange', 'yellow', 'violet'])
			.optional()
			.default('black')
			.describe('Color of the arrow'),
	})
	.meta({
		title: 'Connect Shapes',
		description: 'Connect two shapes with a labeled arrow to show relationships.',
	})

type ConnectShapesAction = z.infer<typeof ConnectShapesAction>

export class ConnectShapesActionUtil extends AgentActionUtil<ConnectShapesAction> {
	static override type = 'connectShapes' as const

	override getSchema() {
		return ConnectShapesAction
	}

	override getInfo(action: Streaming<ConnectShapesAction>) {
		const label = action.label ? ` (${action.label})` : ''
		const description = action.complete
			? `Connected shapes${label}`
			: `Connecting shapes${label}`
		return {
			icon: 'arrow-right' as const,
			description,
		}
	}

	override sanitizeAction(action: Streaming<ConnectShapesAction>, helpers: AgentHelpers) {
		if (!action.complete) return action

		// Ensure both shape IDs exist
		action.fromShapeId = helpers.ensureShapeIdExists(action.fromShapeId)
		action.toShapeId = helpers.ensureShapeIdExists(action.toShapeId)

		// If either doesn't exist, cancel the action
		if (!action.fromShapeId || !action.toShapeId) return null

		return action
	}

	override applyAction(action: Streaming<ConnectShapesAction>, _helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return
		const { editor } = this.agent

		const fromShape = editor.getShape(action.fromShapeId as TLShapeId)
		const toShape = editor.getShape(action.toShapeId as TLShapeId)

		if (!fromShape || !toShape) return

		const fromBounds = editor.getShapePageBounds(fromShape)
		const toBounds = editor.getShapePageBounds(toShape)

		if (!fromBounds || !toBounds) return

		// Calculate arrow endpoints
		const fromCenter = fromBounds.center
		const toCenter = toBounds.center

		const arrowId = createShapeId()
		const fromBindingId = createBindingId()
		const toBindingId = createBindingId()

		// Create the arrow
		editor.createShape({
			id: arrowId,
			type: 'arrow',
			x: fromCenter.x,
			y: fromCenter.y,
			props: {
				start: { x: 0, y: 0 },
				end: { x: toCenter.x - fromCenter.x, y: toCenter.y - fromCenter.y },
				arrowheadStart: 'none',
				arrowheadEnd: 'arrow',
				color: action.color || 'black',
				dash: action.style === 'dashed' ? 'dashed' : action.style === 'dotted' ? 'dotted' : 'solid',
				size: 's',
				richText: action.label ? toRichText(action.label) : toRichText(''),
				labelPosition: 0.5,
			},
		})

		// Create bindings
		editor.createBinding({
			id: fromBindingId,
			type: 'arrow',
			fromId: arrowId,
			toId: fromShape.id,
			props: {
				terminal: 'start',
				isPrecise: false,
				isExact: false,
				normalizedAnchor: { x: 0.5, y: 0.5 },
			},
		})

		editor.createBinding({
			id: toBindingId,
			type: 'arrow',
			fromId: arrowId,
			toId: toShape.id,
			props: {
				terminal: 'end',
				isPrecise: false,
				isExact: false,
				normalizedAnchor: { x: 0.5, y: 0.5 },
			},
		})
	}
}
