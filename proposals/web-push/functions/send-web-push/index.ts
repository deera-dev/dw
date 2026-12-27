import { createClient } from '@supabase/supabase-js'
import { generateRequestDetails } from 'web-push'
import { type PlannedMessage, planMessages, searchWindow } from './plan.ts'

declare const Deno: {
  env: { get: (name: string) => string | undefined }
  serve: (handler: (request: Request) => Promise<Response>) => void
}

type Device = {
  id: string
  endpoint: string
  p256dh: string
  auth: string
  profiles: { notify_urgent: boolean; notify_digest: boolean }
}

const SECONDS_TO_LIVE = 60 * 60
const GONE_STATUSES = [404, 410]

function readSecret(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`${name} is missing`)
  return value
}

const database = createClient(
  readSecret('SUPABASE_URL'),
  readSecret('SUPABASE_SERVICE_ROLE_KEY'),
  { auth: { persistSession: false } },
)

const vapidDetails = {
  subject: readSecret('PUSH_SUBJECT'),
  publicKey: readSecret('PUSH_PUBLIC_KEY'),
  privateKey: readSecret('PUSH_PRIVATE_KEY'),
}

async function claim(device: Device, message: PlannedMessage): Promise<boolean> {
  const { data, error } = await database
    .from('push_deliveries')
    .upsert(
      { subscription_id: device.id, message_key: message.key },
      { onConflict: 'subscription_id,message_key', ignoreDuplicates: true },
    )
    .select('message_key')
  if (error) throw error
  return data.length > 0
}

async function release(device: Device, message: PlannedMessage) {
  const { error } = await database
    .from('push_deliveries')
    .delete()
    .eq('subscription_id', device.id)
    .eq('message_key', message.key)
  if (error) throw error
}

async function forget(device: Device) {
  const { error } = await database.from('push_subscriptions').delete().eq('id', device.id)
  if (error) throw error
}

async function post(device: Device, { key, title, body, url }: PlannedMessage) {
  const request = generateRequestDetails(
    {
      endpoint: device.endpoint,
      keys: { p256dh: device.p256dh, auth: device.auth },
    },
    JSON.stringify({ key, title, body, url }),
    { vapidDetails, TTL: SECONDS_TO_LIVE, urgency: 'high' },
  )
  const headers = new Headers(request.headers as Record<string, string>)
  headers.delete('Content-Length')
  const response = await fetch(request.endpoint, {
    method: request.method,
    headers,
    body: new Uint8Array(request.body),
  })
  await response.body?.cancel()
  return response.status
}

async function deliver(device: Device, message: PlannedMessage) {
  if (!device.profiles[message.audience]) return
  if (!(await claim(device, message))) return
  const status = await post(device, message).catch(() => 0)
  if (GONE_STATUSES.includes(status)) return forget(device)
  if (status < 200 || status >= 300) {
    await release(device, message)
    throw new Error(`The push service answered ${status}`)
  }
}

async function run(): Promise<number> {
  const now = new Date()
  const { from, to } = searchWindow(now)
  const occurrences = await database.rpc('f_upcoming_reminders', {
    p_from: from,
    p_to: to,
  })
  if (occurrences.error) throw occurrences.error
  const messages = planMessages(now, occurrences.data)
  if (messages.length === 0) return 0

  const devices = await database
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth, profiles!inner(notify_urgent, notify_digest)')
    .overrideTypes<Device[], { merge: false }>()
  if (devices.error) throw devices.error

  const results = await Promise.allSettled(
    devices.data.flatMap((device) => messages.map((message) => deliver(device, message))),
  )
  return results.filter(({ status }) => status === 'rejected').length
}

Deno.serve(async (request) => {
  if (request.headers.get('x-cron-secret') !== readSecret('PUSH_CRON_SECRET')) {
    return new Response(null, { status: 401 })
  }
  try {
    const failed = await run()
    return Response.json({ failed }, { status: failed > 0 ? 502 : 200 })
  } catch {
    return Response.json({ failed: 'run' }, { status: 500 })
  }
})
