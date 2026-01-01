import { IRequest } from 'itty-router'
import { Environment } from '../environment'

interface SearchRequest {
	query: string
	numResults?: number
	recency?: string
}

export async function searchWeb(request: IRequest, env: Environment) {
	try {
		const body = await request.json<SearchRequest>()
		const { query, numResults = 5 } = body

		if (!query) {
			return new Response(JSON.stringify({ error: 'Query is required' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			})
		}

		// For now, return a simple DuckDuckGo HTML scraping result
		// In production, you'd use Serper, Tavily, or another search API
		const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`

		const response = await fetch(searchUrl, {
			headers: {
				'User-Agent': 'Mozilla/5.0 (compatible; IdeationCanvas/1.0)',
			},
		})

		if (!response.ok) {
			throw new Error('Search failed')
		}

		const html = await response.text()

		// Simple parsing - extract links and titles
		const results: Array<{ url: string; title: string; snippet: string }> = []
		const linkRegex = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/gi
		const snippetRegex = /<a[^>]+class="result__snippet"[^>]*>([^<]+)<\/a>/gi

		let match
		const links: Array<{ url: string; title: string }> = []
		while ((match = linkRegex.exec(html)) !== null) {
			const url = match[1].replace(/^\/\/duckduckgo.com\/l\/\?uddg=/, '').split('&')[0]
			if (url && url.startsWith('http')) {
				links.push({ url: decodeURIComponent(url), title: match[2] })
			}
		}

		const snippets: string[] = []
		while ((match = snippetRegex.exec(html)) !== null) {
			snippets.push(match[1])
		}

		for (let i = 0; i < Math.min(links.length, numResults); i++) {
			results.push({
				url: links[i].url,
				title: links[i].title,
				snippet: snippets[i] || '',
			})
		}

		return new Response(JSON.stringify({ results }), {
			headers: { 'Content-Type': 'application/json' },
		})
	} catch (error: any) {
		console.error('Search error:', error)
		return new Response(
			JSON.stringify({
				error: error.message || 'Search failed',
				results: []
			}),
			{
				status: 500,
				headers: { 'Content-Type': 'application/json' },
			}
		)
	}
}
