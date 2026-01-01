import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const BuildConceptMapAction = z
	.object({
		_type: z.literal('buildConceptMap'),
		topic: z.string().describe('The main topic/question to explore'),
		approach: z
			.enum(['hierarchical', 'radial', 'network', 'timeline'])
			.optional()
			.default('radial')
			.describe('Layout approach for the concept map'),
		depth: z
			.number()
			.optional()
			.default(2)
			.describe('Depth of exploration (1=shallow, 2=medium, 3=deep)'),
	})
	.meta({
		title: 'Build Concept Map',
		description:
			'Create a comprehensive concept map for ideation, with nodes, relationships, and clusters.',
	})

type BuildConceptMapAction = z.infer<typeof BuildConceptMapAction>

export class BuildConceptMapActionUtil extends AgentActionUtil<BuildConceptMapAction> {
	static override type = 'buildConceptMap' as const

	override getSchema() {
		return BuildConceptMapAction
	}

	override getInfo(action: Streaming<BuildConceptMapAction>) {
		const description = action.complete
			? `Built concept map for "${action.topic}"`
			: `Building concept map for "${action.topic}"`
		return {
			icon: 'light-bulb' as const,
			summary: description,
			description: `Creating a ${action.approach || 'radial'} concept map to explore the topic in depth`,
		}
	}

	override async applyAction(action: Streaming<BuildConceptMapAction>, _helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return

		// This action schedules a series of follow-up actions to build the concept map
		// The actual building is done through a sequence of createIdeaNode, connectShapes, etc.

		const plan = [
			'Create a central node for the main topic',
			'Generate 5-8 key subtopics or pillars',
			'For each subtopic, create 2-4 supporting ideas or questions',
			'Connect related ideas with labeled arrows showing relationships',
			'Group ideas into 2-4 thematic clusters',
			'Add a "Questions" area for open questions and unknowns',
			'Add a "Sources" area ready for evidence cards',
		]

		// Schedule the agent to execute this plan
		this.agent.schedule({
			message: `I'm building a ${action.approach} concept map for "${action.topic}". Here's my plan:\n\n${plan.map((step, i) => `${i + 1}. ${step}`).join('\n')}\n\nI'll start creating the map now.`,
		})

		// Add to the agent's todo list
		plan.forEach((step) => {
			this.agent!.addTodo(step)
		})
	}
}
