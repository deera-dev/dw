import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { samplePlan } from '@/features/finance/plan/sample-plan'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

beforeEach(() => {
  setTables({ profiles, money_plan: samplePlan() })
  setSignedIn(true)
})

afterEach(() => {
  vi.useRealTimers()
})

const introduction = () => screen.queryByRole('region', { name: 'Kenalan sama DW' })

test('Beranda introduces one feature and forgets it when it is known', async () => {
  const { user } = renderApp()
  await waitFor(() => expect(introduction()).toBeVisible())
  await user.click(screen.getByRole('button', { name: 'Sudah tahu' }))
  expect(introduction()).toBeNull()
})

test('a feature that was opened is not introduced again', async () => {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
  vi.useFakeTimers({ now: tomorrow, toFake: ['Date'] })
  const { user } = renderApp()
  await user.click(await screen.findByRole('link', { name: 'Coba' }))
  await waitFor(() => expect(screen.queryByText('Kenalan sama DW')).toBeNull())
  await user.click(await screen.findByRole('link', { name: 'Beranda' }))
  expect(await screen.findByText('Sisa uang')).toBeVisible()
  expect(introduction()).toBeNull()
})
