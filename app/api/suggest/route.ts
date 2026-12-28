import {suggestRequest} from '../../../lib/suggestions'
export async function POST(req:Request){
  return suggestRequest(req)
}
