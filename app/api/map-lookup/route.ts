import { increment } from '../../../db/counts'
import { mapLookupRequest } from '../../../lib/lookup'

export async function POST(req: Request) {
  return mapLookupRequest(req, fetch, () => increment('addresses'))
}
