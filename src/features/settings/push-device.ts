import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

const IPHONE = /iPhone|iPad|iPod/

export type PhoneState = 'on' | 'off' | 'refused' | 'install-first' | 'unsupported'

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

export async function readPhoneState(): Promise<PhoneState | null> {
  if (!(await readPublicKey())) return null
  if (!canReceive()) {
    return IPHONE.test(navigator.userAgent) ? 'install-first' : 'unsupported'
  }
  if (Notification.permission === 'denied') return 'refused'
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
