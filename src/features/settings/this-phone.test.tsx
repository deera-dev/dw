import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { invoke, startStandIn } from '@/test/stand-in-claude'

const subscription = {
  endpoint: 'https://push.example.com/phone',
  unsubscribe: vi.fn(async () => true),
  toJSON: () => ({
    endpoint: 'https://push.example.com/phone',
    keys: { p256dh: 'key', auth: 'secret' },
  }),
}
const pushManager = {
  getSubscription: vi.fn(),
  subscribe: vi.fn(async () => subscription),
}
const registration = { pushManager }

function stubBrowser(permission: NotificationPermission) {
  vi.stubGlobal('PushManager', class {})
  vi.stubGlobal('Notification', {
    permission,
    requestPermission: async () => permission,
  })
  vi.stubGlobal(
    'navigator',
    Object.create(navigator, {
      serviceWorker: {
        value: {
          getRegistration: async () => registration,
          register: vi.fn(),
          ready: Promise.resolve(registration),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        },
      },
    }),
  )
}

const findSwitch = () => screen.findByRole('checkbox', { name: /^Kabari di HP ini/ })

beforeEach(() => {
  pushManager.getSubscription.mockResolvedValue(null)
  setTables({ profiles, push_public_key: 'public-key' })
  setSignedIn(true)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('connects this phone', async () => {
  stubBrowser('granted')
  const { user } = renderApp('/settings')
  await user.click(await findSwitch())
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      {
        table: 'push_subscriptions',
        action: 'insert',
        value: {
          endpoint: 'https://push.example.com/phone',
          p256dh: 'key',
          auth: 'secret',
        },
      },
    ]),
  )
})

test('forgets this phone before signing out', async () => {
  stubBrowser('granted')
  pushManager.getSubscription.mockResolvedValue(subscription)
  const { user } = renderApp('/menu')
  await user.click(await screen.findByRole('button', { name: 'Keluar' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([
      { table: 'push_subscriptions', action: 'delete' },
    ]),
  )
  expect(subscription.unsubscribe).toHaveBeenCalled()
  expect(await screen.findByLabelText('Kata sandi')).toBeVisible()
})

test('says what to do when the notifications are refused', async () => {
  stubBrowser('denied')
  renderApp('/settings')
  expect(await findSwitch()).toBeDisabled()
  expect(screen.getByText(/Izin notifikasinya mati/)).toBeVisible()
})

test('sends an iPhone to the home screen first', async () => {
  vi.stubGlobal(
    'navigator',
    Object.create(navigator, { userAgent: { value: 'Mozilla/5.0 (iPhone)' } }),
  )
  renderApp('/settings')
  expect(await screen.findByText(/Tambah ke Layar Utama/)).toBeVisible()
})

test('says so when the sender is not ready yet', async () => {
  stubBrowser('granted')
  setTables({ profiles, push_public_key: null })
  renderApp('/settings')
  expect(await findSwitch()).toBeDisabled()
  expect(screen.getByText(/^Pengirim notifikasinya belum siap/)).toBeVisible()
})

test.each([
  [{ data: { sent: true, status: 201 } }, /^Sudah dikirim/],
  [{ data: { sent: false, status: 410 } }, /^HP ini belum terdaftar/],
  [{ data: { sent: false, status: 403 } }, /kode 403/],
  [{ data: null, error: new Error('offline') }, /^Pengirim notifikasinya tidak menjawab/],
])('says how a test went: %o', async (answer, words) => {
  stubBrowser('granted')
  pushManager.getSubscription.mockResolvedValue(subscription)
  setTables({
    profiles,
    push_public_key: 'public-key',
    push_subscriptions: [{ id: 'phone' }],
  })
  startStandIn()
  invoke.mockResolvedValueOnce(answer)
  const { user } = renderApp('/settings')
  await user.click(await screen.findByRole('button', { name: 'Coba notifikasi' }))
  expect(await screen.findByText(words)).toBeVisible()
  expect(invoke).toHaveBeenCalledWith('send-web-push', {
    body: { test: subscription.endpoint },
  })
})
