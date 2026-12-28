// Vinext imports optional Cloudflare tracing when its Worker bundle loads.
// Node has no Workers runtime. Supply just the absent tracing export while
// loading the compiled app for local review and tests, never in production.
import { registerHooks } from 'node:module'

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers') {
      return { shortCircuit: true, url: 'data:text/javascript,export const tracing = undefined' }
    }
    return nextResolve(specifier, context)
  },
})

async function loadWorker() {
  try {
    return (await import('../dist/server/index.js')).default
  } finally {
    hooks.deregister()
  }
}

export default await loadWorker()
