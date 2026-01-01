import z from 'zod'
import { AgentHelpers } from '../AgentHelpers'
import { Streaming } from '../types/Streaming'
import { AgentActionUtil } from './AgentActionUtil'

const SearchWebAction = z
	.object({
		_type: z.literal('searchWeb'),
		query: z.string().describe('The search query'),
		numResults: z.number().optional().describe('Number of results to return (default: 5)'),
	})
	.meta({
		title: 'Search Web',
		description: 'Search the web for information and return relevant URLs with titles and snippets.',
	})

type SearchWebAction = z.infer<typeof SearchWebAction>

export class SearchWebActionUtil extends AgentActionUtil<SearchWebAction> {
	static override type = 'searchWeb' as const

	override getSchema() {
		return SearchWebAction
	}

	override getInfo(action: Streaming<SearchWebAction>) {
		const description = action.complete
			? `Searched web for "${action.query}"`
			: `Searching web for "${action.query}"`
		return {
			icon: 'search' as const,
			description,
		}
	}

	override async applyAction(action: Streaming<SearchWebAction>, _helpers: AgentHelpers) {
		if (!action.complete) return
		if (!this.agent) return

		try {
			const results = await searchWeb(action.query, action.numResults || 5)
			this.agent.schedule({
				data: [
					{
						type: 'searchResults',
						query: action.query,
						results,
					},
				],
			})
		} catch (error: any) {
			console.error('Search error:', error)
			this.agent.schedule({
				data: [
					{
						type: 'error',
						message: `Failed to search: ${error.message}`,
					},
				],
			})
		}
	}
}

export async function searchWeb(query: string, numResults: number = 5) {
	const response = await fetch('/search', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ query, numResults }),
	})

	if (!response.ok) {
		throw new Error(`Search failed: ${response.statusText}`)
	}

	const data = await response.json()
	return data.results || []
}
