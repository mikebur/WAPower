import { increment, readCounts } from '../../../db/counts'

const headers = { 'Cache-Control': 'no-store' }

async function respond(write: boolean) {
  try {
    const counts = write ? await increment('firstVisits') : await readCounts()
    return Response.json(counts, { headers })
  } catch {
    return new Response(null, { status: 503, headers })
  }
}

export function GET() {
  return respond(false)
}

export async function POST(req: Request) {
  // The browser can only report a visit, without a payload or a custom amount.
  if (req.headers.get('Origin') !== new URL(req.url).origin ||
      req.headers.get('X-WAPower-Visit') !== '1') {
    return new Response(null, { status: 403, headers })
  }
  // Some runtimes expose an empty stream even for a bodyless POST.
  if (req.body && !(await req.body.getReader().read()).done) {
    return new Response(null, { status: 400, headers })
  }
  return respond(true)
}
