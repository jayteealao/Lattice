import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const UnfurlUrlAction = z
	.object({
		_type: z.literal('unfurlUrl'),
		url: z.string().url().describe('The URL to unfurl'),
	})
	.meta({
		title: 'Unfurl URL',
		description: 'Extract metadata (title, description, image, favicon) from a URL.',
	})

type UnfurlUrlAction = z.infer<typeof UnfurlUrlAction>

export class UnfurlUrlActionUtil extends AgentActionUtil<UnfurlUrlAction> {
	static override type = 'unfurlUrl' as const

	override getSchema() {
		return UnfurlUrlAction
	}

	override getInfo(action: Streaming<UnfurlUrlAction>) {
		const description = action.complete ? `Unfurled ${action.url}` : `Unfurling ${action.url}`
		return {
			icon: 'external-link' as const,
			description,
		}
	}

	override async applyAction(action: Streaming<UnfurlUrlAction>, _helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return

		try {
			const metadata = await unfurlUrl(action.url)
			this.agent.schedule({
				data: [
					{
						type: 'unfurledUrl',
						...metadata,
					},
				],
			})
		} catch (error: any) {
			console.error('Unfurl error:', error)
			this.agent.schedule({
				data: [
					{
						type: 'error',
						message: `Failed to unfurl URL: ${error.message}`,
					},
				],
			})
		}
	}
}

export async function unfurlUrl(url: string) {
	const response = await fetch('/unfurl', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ url }),
	})

	if (!response.ok) {
		throw new Error(`Unfurl failed: ${response.statusText}`)
	}

	return await response.json()
}
