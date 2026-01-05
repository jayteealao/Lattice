import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react-swc'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vite'
import { zodLocalePlugin } from './scripts/vite-zod-locale-plugin.js'

// Check if we should use hybrid mode (Node.js for some routes)
const useHybridMode = process.env.USE_HYBRID_MODE === 'true'

// https://vitejs.dev/config/
export default defineConfig(() => {
	const config: any = {
		plugins: [
			zodLocalePlugin(fileURLToPath(new URL('./scripts/zod-locales-shim.js', import.meta.url))),
			cloudflare(), // Always use Cloudflare plugin for /stream and Durable Objects
			react(
				/* EXCLUDE_FROM_TEMPLATE_EXPORT_START */
				{ tsDecorators: true }
				/* EXCLUDE_FROM_TEMPLATE_EXPORT_END */
			),
		],
		optimizeDeps: {
			exclude: ['jsdom', '@mozilla/readability', 'unfurl.js', 'cheerio', 'node-html-parser'],
		},
		ssr: {
			external: ['jsdom', '@mozilla/readability', 'unfurl.js', 'cheerio', 'node-html-parser'],
		},
	}

	// In hybrid mode, proxy specific routes to Node.js backend
	if (useHybridMode) {
		config.server = {
			proxy: {
				'/unfurl': {
					target: 'http://localhost:8787',
					changeOrigin: true,
				},
				'/readable': {
					target: 'http://localhost:8787',
					changeOrigin: true,
				},
				'/search': {
					target: 'http://localhost:8787',
					changeOrigin: true,
				},
				// /stream stays with Cloudflare Workers (not proxied)
			},
		}
	}

	return config
})
