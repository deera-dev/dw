import { ModelRefusedError } from './model-refused.ts'
import {
  LONGEST_REQUEST,
  type ModelReply,
  type ModelRequest,
  modelRequest,
} from './request.ts'

export type Helpers = {
  claimCall: (authorization: string) => Promise<'allowed' | 'stranger' | 'full'>
  ask: (request: ModelRequest) => Promise<ModelReply>
}

const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST',
}

function refuse(status: number, problem: string): Response {
  return Response.json({ problem }, { status, headers: HEADERS })
}

async function readRequest(request: Request): Promise<ModelRequest | null> {
  const body = await request.text()
  if (body.length > LONGEST_REQUEST) return null
  try {
    return modelRequest.parse(JSON.parse(body))
  } catch {
    return null
  }
}

export async function handleRequest(
  request: Request,
  { claimCall, ask }: Helpers,
): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { headers: HEADERS })
  if (request.method !== 'POST') return refuse(405, 'method')
  const authorization = request.headers.get('authorization')
  if (!authorization) return refuse(401, 'stranger')

  const asked = await readRequest(request)
  if (!asked) return refuse(400, 'request')

  try {
    const claim = await claimCall(authorization)
    if (claim === 'stranger') return refuse(401, claim)
    if (claim === 'full') return refuse(429, claim)
    return Response.json(await ask(asked), { headers: HEADERS })
  } catch (error) {
    if (error instanceof ModelRefusedError) {
      return Response.json(
        { problem: 'refused', code: error.status },
        { status: 502, headers: HEADERS },
      )
    }
    return refuse(503, 'unavailable')
  }
}
