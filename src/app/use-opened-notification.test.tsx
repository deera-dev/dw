import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

let kept: string | null = null
const worker = new EventTarget()

beforeEach(() => {
  setTables({ profiles })
  setSignedIn(true)
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'test', serviceWorker: worker })
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async () => (kept === null ? undefined : new Response(kept)),
      delete: async () => {
        kept = null
      },
    }),
  })
})
afterEach(() => {
  kept = null
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('a notification opens its page when the app was closed', async () => {
  kept = '/money/review'
  const { history } = renderApp()
  await waitFor(() => expect(history.location.pathname).toBe('/money/review'))
  expect(kept).toBeNull()
})

test('a notification opens its page when the app is already open', async () => {
  const { history } = renderApp()
  expect(await screen.findByText('Sisa uang')).toBeVisible()
  kept = '/money/question?bill=11111111-1111-4111-8111-111111111111'
  worker.dispatchEvent(new Event('message'))
  await waitFor(() => expect(history.location.pathname).toBe('/money/question'))
})
