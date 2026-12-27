import type { NoteAnswer } from './answer.ts'
import { ModelRefusedError } from './model-refused.ts'
import { type NoteRequest, noteRequest } from './request.ts'

export type Helpers = {
  claimCall: (authorization: string) => Promise<'allowed' | 'stranger' | 'full'>
  askModel: (request: NoteRequest) => Promise<NoteAnswer>
}

const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST',
}

function refuse(status: number, problem: string): Response {
  return Response.json({ problem }, { status, headers: HEADERS })
}

export async function handleNote(request: Request, helpers: Helpers): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { headers: HEADERS })
  if (request.method !== 'POST') return refuse(405, 'method')
  const authorization = request.headers.get('authorization')
  if (!authorization) return refuse(401, 'stranger')

  const body = noteRequest.safeParse(await request.json().catch(() => null))
  if (!body.success) return refuse(400, 'request')

  try {
    const claim = await helpers.claimCall(authorization)
    if (claim === 'stranger') return refuse(401, claim)
    if (claim === 'full') return refuse(429, claim)
    return Response.json(await helpers.askModel(body.data), { headers: HEADERS })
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
