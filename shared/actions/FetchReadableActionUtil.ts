import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const FetchReadableAction = z
	.object({
		_type: z.literal('fetchReadable'),
		url: z.string().url().describe('The URL to extract readable content from'),
	})
	.meta({
		title: 'Fetch Readable Content',
		description: 'Extract the main text content from a webpage for reading and summarization.',
	})

type FetchReadableAction = z.infer<typeof FetchReadableAction>

export class FetchReadableActionUtil extends AgentActionUtil<FetchReadableAction> {
	static override type = 'fetchReadable' as const

	override getSchema() {
		return FetchReadableAction
	}

	override getInfo(action: Streaming<FetchReadableAction>) {
		const description = action.complete
			? `Fetched content from ${action.url}`
			: `Fetching content from ${action.url}`
		return {
			icon: 'file-text' as const,
			description,
		}
	}

	override async applyAction(action: Streaming<FetchReadableAction>, _helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return

		try {
			const content = await fetchReadable(action.url)
			this.agent.schedule({
				data: [
					{
						type: 'readableContent',
						...content,
					},
				],
			})
		} catch (error: any) {
			console.error('Fetch readable error:', error)
			this.agent.schedule({
				data: [
					{
						type: 'error',
						message: `Failed to fetch readable content: ${error.message}`,
					},
				],
			})
		}
	}
}

export async function fetchReadable(url: string) {
	const response = await fetch('/readable', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ url }),
	})

	if (!response.ok) {
		throw new Error(`Fetch readable failed: ${response.statusText}`)
	}

	return await response.json()
}
