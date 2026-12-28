import { lookupRequest } from '../../../lib/lookup'
export async function POST(req: Request) {
  return lookupRequest(req)
}
