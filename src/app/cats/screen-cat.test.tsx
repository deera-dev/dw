import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { samplePlan, samplePocket } from '@/features/finance/plan/sample-plan'
import { setTables } from '@/test/fake-supabase'
import { renderApp } from '@/test/render-app'
import { startChat, tables } from '../chat/test-support/chat'

beforeEach(startChat)
afterEach(() => vi.useRealTimers())

const catLink = (name: string) =>
  screen.findByRole('link', { name: new RegExp(`Ngobrol sama ${name}`) })

const overspent = samplePlan({
  pockets: [samplePocket('Jajan', { allocated: 100_000, spent: 150_000 })],
})

async function expectDrawing(name: string, drawing: string) {
  await waitFor(async () => {
    const picture = (await catLink(name)).querySelector('img')
    expect(picture).toHaveAttribute('src', `/cats/${drawing}.svg`)
  })
}

test('Joji hisses on the money page and takes the subject to the chat', async () => {
  setTables({ ...tables, money_plan: overspent })
  const { user, history } = renderApp('/money')
  expect(await screen.findByText('Hsss, Jajan lebih Rp50.000.')).toBeVisible()
  await expectDrawing('Joji', 'joji-hissing')
  await user.click(await catLink('Joji'))
  expect(await screen.findByRole('button', { name: 'Sisa Jajan berapa?' })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Kembali' }))
  await waitFor(() => expect(history.location.pathname).toBe('/money'))
})

test('Joji speaks about this month only', async () => {
  setTables({ ...tables, money_plan: overspent })
  const { history } = renderApp('/money/plan')
  expect(await screen.findByText('Hsss, Jajan lebih Rp50.000.')).toBeVisible()
  act(() => history.push('/money/plan?month=2026-11'))
  await expectDrawing('Joji', 'joji-calm')
})

test('Jejen speaks for the days, and never gets angry about money', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-27T09:00:00'), toFake: ['Date'] })
  setTables({ ...tables, money_plan: overspent })
  renderApp('/')
  expect(await screen.findByText('Hari ini udah nggak ada pengingat.')).toBeVisible()
  await expectDrawing('Jejen', 'jejen-happy')
})

test('in the evening the home page belongs to Joji when a pocket ran over', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-27T20:00:00'), toFake: ['Date'] })
  setTables({ ...tables, money_plan: overspent })
  renderApp('/')
  expect(await screen.findByText('Hsss, Jajan lebih Rp50.000.')).toBeVisible()
})

test('Jejen sleeps at night', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-27T23:00:00'), toFake: ['Date'] })
  setTables({ ...tables, money_plan: null })
  renderApp('/')
  await expectDrawing('Jejen', 'jejen-asleep')
})

test('the health page says nothing about the body', async () => {
  renderApp('/health')
  await expectDrawing('Jejen', 'jejen-calm')
  expect((await catLink('Jejen')).textContent?.trim()).toBe('Ngobrol sama Jejen')
})

test('the chat has no second cat above it', async () => {
  renderApp('/chat')
  await screen.findByLabelText('Tanya atau catat')
  expect(screen.queryByRole('link', { name: /Ngobrol sama/ })).toBeNull()
})
