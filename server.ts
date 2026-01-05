import express, { Request, Response } from 'express'
import cors from 'cors'
import { Readability } from '@mozilla/readability'
import { JSDOM } from 'jsdom'
import { unfurl } from 'unfurl.js'

const app = express()
const PORT = process.env.PORT || 8787

// Middleware
app.use(cors({ origin: '*' }))
app.use(express.json())

// Environment variables (for future use if needed)
const env = {
	OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
	ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
	GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
	OPENAI_API_KEY: process.env.OPENAI_API_KEY,
	APP_PUBLIC_URL: process.env.APP_PUBLIC_URL,
}

// Health check
app.get('/health', (req: Request, res: Response) => {
	res.json({ status: 'ok', backend: 'node' })
})

// Unfurl URL route
app.post('/unfurl', async (req: Request, res: Response) => {
	try {
		const { url } = req.body

		if (!url) {
			return res.status(400).json({ error: 'URL is required' })
		}

		// Basic SSRF protection
		const urlObj = new URL(url)
		if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
			return res.status(400).json({ error: 'Invalid URL protocol' })
		}

		// Block private IP ranges
		const hostname = urlObj.hostname
		if (
			hostname === 'localhost' ||
			hostname.startsWith('127.') ||
			hostname.startsWith('192.168.') ||
			hostname.startsWith('10.') ||
			hostname.match(/^172\.(1[6-9]|2\d|3[01])\./)
		) {
			return res.status(400).json({ error: 'Cannot fetch from private network' })
		}

		const metadata = await unfurl(url)

		const result = {
			url,
			title: metadata.title || '',
			description: metadata.description || '',
			image: metadata.open_graph?.images?.[0]?.url || metadata.twitter_card?.images?.[0]?.url || '',
			siteName: metadata.open_graph?.site_name || urlObj.hostname,
		}

		res.json(result)
	} catch (error: any) {
		console.error('Unfurl error:', error)
		res.status(500).json({ error: error.message || 'Failed to unfurl URL' })
	}
})

// Fetch readable content route
app.post('/readable', async (req: Request, res: Response) => {
	try {
		const { url } = req.body

		if (!url) {
			return res.status(400).json({ error: 'URL is required' })
		}

		// Basic SSRF protection
		const urlObj = new URL(url)
		if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
			return res.status(400).json({ error: 'Invalid URL protocol' })
		}

		// Block private IP ranges
		const hostname = urlObj.hostname
		if (
			hostname === 'localhost' ||
			hostname.startsWith('127.') ||
			hostname.startsWith('192.168.') ||
			hostname.startsWith('10.') ||
			hostname.match(/^172\.(1[6-9]|2\d|3[01])\./)
		) {
			return res.status(400).json({ error: 'Cannot fetch from private network' })
		}

		const response = await fetch(url, {
			headers: {
				'User-Agent': 'Mozilla/5.0 (compatible; IdeationCanvas/1.0)',
			},
		})

		if (!response.ok) {
			throw new Error('Failed to fetch URL')
		}

		const html = await response.text()
		const dom = new JSDOM(html, { url })
		const reader = new Readability(dom.window.document)
		const article = reader.parse()

		if (!article) {
			return res.status(500).json({ error: 'Could not extract readable content' })
		}

		// Limit text to ~10k characters to be token-safe
		const maxLength = 10000
		const text = article.textContent.slice(0, maxLength)
		const excerpt = article.excerpt.slice(0, 500)

		const result = {
			url,
			title: article.title,
			text,
			excerpt,
			length: article.length,
			siteName: article.siteName || urlObj.hostname,
		}

		res.json(result)
	} catch (error: any) {
		console.error('Readable extraction error:', error)
		res.status(500).json({ error: error.message || 'Failed to extract readable content' })
	}
})

// Search web route (placeholder - will be imported from worker/routes/search)
app.post('/search', async (req: Request, res: Response) => {
	try {
		const { query } = req.body

		if (!query) {
			return res.status(400).json({ error: 'Query is required' })
		}

		// TODO: Implement actual search functionality
		// For now, return empty results
		res.json({ results: [] })
	} catch (error: any) {
		console.error('Search error:', error)
		res.status(500).json({ error: error.message || 'Search failed' })
	}
})

// Note: /stream endpoint is handled by Cloudflare Workers
// This Node.js backend only handles /unfurl, /readable, and /search

app.listen(PORT, () => {
	console.log(`\n🚀 Node.js backend server running on http://localhost:${PORT}`)
	console.log(`   Hybrid Mode: Handles Node.js-compatible routes only`)
	console.log(`   Routes:`)
	console.log(`   - POST /unfurl (URL metadata)`)
	console.log(`   - POST /readable (Article extraction)`)
	console.log(`   - POST /search (Web search)`)
	console.log(`   Note: /stream handled by Cloudflare Workers\n`)
})
