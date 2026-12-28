import { isGenuine, readAnswer } from './answers.ts'
import { type Database, openDatabase, StepError } from './database.ts'
import { deliver, push, type Sender } from './delivery.ts'
import type { Notice } from './message.ts'
import { planFor } from './plan.ts'
import { readSituation } from './situation.ts'
import { createKeyPair, type KeyPair, type PushTarget } from './web-push.ts'

declare const Deno: {
  env: { get: (name: string) => string | undefined }
  serve: (handler: (request: Request) => Promise<Response>) => void
}

type Settings = {
  public_key: string | null
  private_key: string | null
  cron_secret: string
}

const APP_URL = 'https://dw.deera.id'
const JOIN_WAIT_MS = 6000
const HEADERS = {
  'access-control-allow-origin': APP_URL,
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST',
}
const TEST_MESSAGE: Notice = {
  key: 'test',
  who: 'jejen',
  title: 'Notifikasi DW nyala',
  body: 'Mulai sekarang Joji dan Jejen bisa ngabarin ke HP ini.',
  url: '/settings',
}

const url = Deno.env.get('SUPABASE_URL') ?? ''

function readKeys(...names: string[]): string[] {
  return names.flatMap((name) => {
    const value = Deno.env.get(name)
    if (!value) return []
    return value.startsWith('{') ? Object.values<string>(JSON.parse(value)) : [value]
  })
}

function openAsServer(): Database {
  return openDatabase(url, readKeys('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS'))
}

async function readSettings(database: Database): Promise<Settings> {
  const [settings] = await database.ask<Settings[]>({
    step: 'settings',
    path: 'push_settings?select=public_key,private_key,cron_secret',
  })
  if (!settings) throw new StepError('settings', 404)
  return settings
}

async function preparePair(database: Database, settings: Settings): Promise<KeyPair> {
  if (settings.public_key && settings.private_key) {
    return { publicKey: settings.public_key, privateKey: settings.private_key }
  }
  const { publicKey, privateKey } = await createKeyPair()
  await database.ask({
    step: 'keys',
    path: 'push_settings?public_key=is.null',
    method: 'PATCH',
    body: { public_key: publicKey, private_key: privateKey },
  })
  const kept = await readSettings(database)
  if (!kept.public_key || !kept.private_key) throw new StepError('keys', 409)
  return { publicKey: kept.public_key, privateKey: kept.private_key }
}

function senderFor(settings: Settings, keys: KeyPair): Sender {
  return {
    subject: APP_URL,
    keys,
    secret: settings.cron_secret,
    answerUrl: `${url}/functions/v1/send-web-push`,
  }
}

async function run(database: Database, settings: Settings): Promise<void> {
  const sender = senderFor(settings, await preparePair(database, settings))
  const situation = await readSituation(database, new Date())
  const results = await Promise.allSettled(
    situation.facts.people.flatMap((person) => {
      const messages = planFor(person, situation)
      return person.phones.map((phone) =>
        deliver(database, { ...phone, person: person.id }, messages, sender),
      )
    }),
  )
  const failure = results.find((result) => result.status === 'rejected')
  if (failure) throw failure.reason
}

async function sendTest(authorization: string, endpoint: string): Promise<Response> {
  const [key = ''] = readKeys('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS')
  const [phone] = await openDatabase(url, { key, authorization }).ask<PushTarget[]>({
    step: 'phone',
    path: `push_subscriptions?select=endpoint,p256dh,auth&endpoint=eq.${encodeURIComponent(endpoint)}`,
  })
  if (!phone) return Response.json({ sent: false, status: 404 }, { headers: HEADERS })
  const database = openAsServer()
  const settings = await readSettings(database)
  const sender = senderFor(settings, await preparePair(database, settings))
  const receiver = { ...phone, person: '' }
  const status = await push(receiver, TEST_MESSAGE, sender).catch(() => 0)
  return Response.json(
    { sent: status >= 200 && status < 300, status },
    { headers: HEADERS },
  )
}

async function takeAnswer(value: unknown): Promise<Response> {
  const given = readAnswer(value)
  const database = openAsServer()
  const { cron_secret: secret } = await readSettings(database)
  if (!given || !(await isGenuine(secret, given))) {
    return Response.json({ step: 'signature' }, { status: 401, headers: HEADERS })
  }
  await database.ask({
    step: 'answer',
    path: 'rpc/push_answer',
    method: 'POST',
    body: {
      p_person_id: given.person,
      p_kind: given.kind,
      p_ref: given.ref,
      p_answer: given.answer,
    },
  })
  return Response.json({ step: 'done' }, { headers: HEADERS })
}

async function respond(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { headers: HEADERS })
  const secret = request.headers.get('x-cron-secret')
  if (secret === null) {
    const { test, answer } = await request.json()
    if (answer !== undefined) return takeAnswer(answer)
    const authorization = request.headers.get('authorization')
    if (typeof test !== 'string' || !authorization) {
      return Response.json({ step: 'request' }, { status: 400, headers: HEADERS })
    }
    return sendTest(authorization, test)
  }
  const database = openAsServer()
  const settings = await readSettings(database)
  if (secret !== settings.cron_secret) {
    return Response.json({ step: 'secret' }, { status: 401 })
  }
  const { wait } = await request.json()
  if (wait) await new Promise((resolve) => setTimeout(resolve, JOIN_WAIT_MS))
  await run(database, settings)
  return Response.json({ step: 'done' })
}

Deno.serve((request) =>
  respond(request).catch((error: unknown) => {
    const problem =
      error instanceof StepError
        ? { step: error.step, status: error.status, code: error.code }
        : { step: 'unknown', name: error instanceof Error ? error.name : '' }
    return Response.json(problem, { status: 500, headers: HEADERS })
  }),
)
