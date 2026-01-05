import { ExecutionContext } from '@cloudflare/workers-types'
import { WorkerEntrypoint } from 'cloudflare:workers'
import { AutoRouter, cors, error, IRequest } from 'itty-router'
import { Environment } from './environment'
import { stream } from './routes/stream'
// import { unfurlUrl } from './routes/unfurl' // Handled by Node.js backend in hybrid mode
import { searchWeb } from './routes/search'
// import { fetchReadable } from './routes/readable' // Handled by Node.js backend in hybrid mode

const { preflight, corsify } = cors({ origin: '*' })

const router = AutoRouter<IRequest, [env: Environment, ctx: ExecutionContext]>({
	before: [preflight],
	finally: [corsify],
	catch: (e) => {
		console.error(e)
		return error(e)
	},
})
	.post('/stream', stream)
	// .post('/unfurl', unfurlUrl) // Proxied to Node.js backend in hybrid mode
	.post('/search', searchWeb)
	// .post('/readable', fetchReadable) // Proxied to Node.js backend in hybrid mode

export default class extends WorkerEntrypoint<Environment> {
	override fetch(request: Request): Promise<Response> {
		return router.fetch(request, this.env, this.ctx)
	}
}

// Make the durable object available to the cloudflare worker
export { AgentDurableObject } from './do/AgentDurableObject'
