import { IRequest } from 'itty-router'
import { Readability } from '@mozilla/readability'
import { JSDOM } from 'jsdom'
import { Environment } from '../environment'

interface ReadableRequest {
	url: string
}

export async function fetchReadable(request: IRequest, env: Environment) {
	try {
		const body = await request.json<ReadableRequest>()
		const { url } = body

		if (!url) {
			return new Response(JSON.stringify({ error: 'URL is required' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			})
		}

		// Basic SSRF protection
		const urlObj = new URL(url)
		if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
			return new Response(JSON.stringify({ error: 'Invalid URL protocol' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			})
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
			return new Response(JSON.stringify({ error: 'Cannot fetch from private network' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			})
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
			return new Response(JSON.stringify({ error: 'Could not extract readable content' }), {
				status: 500,
				headers: { 'Content-Type': 'application/json' },
			})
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

		return new Response(JSON.stringify(result), {
			headers: { 'Content-Type': 'application/json' },
		})
	} catch (error: any) {
		console.error('Readable extraction error:', error)
		return new Response(JSON.stringify({ error: error.message || 'Failed to extract readable content' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
