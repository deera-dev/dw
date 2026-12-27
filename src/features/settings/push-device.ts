import { z } from 'zod'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

const IPHONE = /iPhone|iPad|iPod/

export type PhoneState =
  'waiting' | 'on' | 'off' | 'refused' | 'install-first' | 'unsupported'

function canReceive(): boolean {
  return (
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  )
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!canReceive()) return null
  const registration = await navigator.serviceWorker.getRegistration()
  return (await registration?.pushManager.getSubscription()) ?? null
}

function readPublicKey(): Promise<string | null> {
  return unwrap(supabase.rpc('push_public_key'))
}

export async function readPhoneState(): Promise<PhoneState> {
  if (!canReceive()) {
    return IPHONE.test(navigator.userAgent) ? 'install-first' : 'unsupported'
  }
  if (Notification.permission === 'denied') return 'refused'
  if (!(await readPublicKey())) return 'waiting'
  const subscription = await currentSubscription()
  if (!subscription) return 'off'
  const saved = await unwrap(
    supabase
      .from('push_subscriptions')
      .select('id')
      .eq('endpoint', subscription.endpoint)
      .maybeSingle(),
  )
  return saved ? 'on' : 'off'
}

export async function connectThisPhone() {
  if ((await Notification.requestPermission()) !== 'granted') return
  const applicationServerKey = await readPublicKey()
  if (!applicationServerKey) throw new Error('The push key is not ready')
  await navigator.serviceWorker.register('/sw.js')
  const { pushManager } = await navigator.serviceWorker.ready
  await (await pushManager.getSubscription())?.unsubscribe()
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  })
  const { endpoint, keys } = subscription.toJSON()
  if (!endpoint || !keys?.p256dh || !keys.auth) {
    throw new Error('The browser gave an incomplete subscription')
  }
  await unwrap(
    supabase
      .from('push_subscriptions')
      .insert({ endpoint, p256dh: keys.p256dh, auth: keys.auth }),
  )
}

export async function disconnectThisPhone() {
  const subscription = await currentSubscription()
  if (!subscription) return
  await subscription.unsubscribe()
  await unwrap(
    supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint),
  )
}

const testAnswer = z.object({ sent: z.boolean(), status: z.number() })
const GONE_STATUSES = [404, 410]

export type TestResult =
  | { kind: 'sent' | 'permission' | 'phone' | 'sender' }
  | { kind: 'refused'; status: number }

export async function testThisPhone(): Promise<TestResult> {
  if (Notification.permission !== 'granted') return { kind: 'permission' }
  const subscription = await currentSubscription()
  if (!subscription) return { kind: 'phone' }
  const { data } = await supabase.functions.invoke('send-web-push', {
    body: { test: subscription.endpoint },
  })
  const answer = testAnswer.safeParse(data).data
  if (!answer) return { kind: 'sender' }
  if (answer.sent) return { kind: 'sent' }
  if (GONE_STATUSES.includes(answer.status)) return { kind: 'phone' }
  return { kind: 'refused', status: answer.status }
}
