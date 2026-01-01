import { IRequest } from 'itty-router'
import { unfurl } from 'unfurl.js'
import { Environment } from '../environment'

interface UnfurlRequest {
	url: string
}

export async function unfurlUrl(request: IRequest, env: Environment) {
	try {
		const body = await request.json<UnfurlRequest>()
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

		const metadata = await unfurl(url, {
			oembed: true,
			timeout: 10000,
		})

		const result = {
			url,
			title: metadata.title || metadata.open_graph?.title || url,
			description:
				metadata.description || metadata.open_graph?.description || metadata.twitter_card?.description || '',
			image:
				metadata.open_graph?.images?.[0]?.url ||
				metadata.twitter_card?.images?.[0]?.url ||
				metadata.favicon ||
				'',
			favicon: metadata.favicon || '',
			siteName: metadata.open_graph?.site_name || urlObj.hostname,
		}

		return new Response(JSON.stringify(result), {
			headers: { 'Content-Type': 'application/json' },
		})
	} catch (error: any) {
		console.error('Unfurl error:', error)
		return new Response(JSON.stringify({ error: error.message || 'Failed to unfurl URL' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		})
	}
}
