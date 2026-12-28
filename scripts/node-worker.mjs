// Vinext imports optional Cloudflare tracing when its Worker bundle loads.
// Node has no Workers runtime. Supply tracing and an empty binding set while
// loading the compiled app for local review and tests, never in production.
import { registerHooks } from 'node:module'

// Keep this hook active for lazy-loaded API routes as well as the initial bundle.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers') {
      return { shortCircuit: true, url: 'data:text/javascript,export const tracing = undefined, env = {}' }
    }
    return nextResolve(specifier, context)
  },
})

export default (await import('../dist/server/index.js')).default
