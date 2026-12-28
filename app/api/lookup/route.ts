import { increment } from '../../../db/counts'
import { lookupRequest } from '../../../lib/lookup'

export async function POST(req: Request) {
  return lookupRequest(req, fetch, new Date(), () => increment('addresses'))
}
