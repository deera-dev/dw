import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

async function wait(seconds: number) {
  for (let second = 0; second < seconds; second += 1) {
    await act(() => vi.advanceTimersByTimeAsync(1000))
  }
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  Element.prototype.scrollIntoView = vi.fn()
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  setTables({ profiles })
  setSignedIn(true)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function start() {
  renderApp('/health/exercise')
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(await screen.findByRole('button', { name: 'Mulai olahraga' }))
  return user
}

test('records a move by itself once its time is over, then rests', async () => {
  await start()
  expect(screen.getByRole('timer')).toHaveTextContent('1:00')
  await wait(50)
  expect(recordedWrites).toEqual([])
  await wait(10)
  expect(recordedWrites).toMatchObject([
    { table: 'exercise_logs', value: [{ created_by: 'first', duration_minutes: 1 }] },
  ])
  expect(screen.getByText('Istirahat, berikutnya')).toBeVisible()
  await wait(12)
  expect(screen.getByText(/^Gerakan 2 dari/)).toBeVisible()
})

test('records nothing while it is paused or when a move is skipped', async () => {
  const user = await start()
  await user.click(screen.getByRole('button', { name: 'Jeda' }))
  await wait(90)
  await user.click(screen.getByRole('button', { name: 'Lewati' }))
  await user.click(screen.getByRole('button', { name: 'Berhenti' }))
  expect(await screen.findByRole('button', { name: 'Mulai olahraga' })).toBeVisible()
  expect(recordedWrites).toEqual([])
})

test('marks everything as done in one tap', async () => {
  renderApp('/health/exercise')
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const all = await screen.findAllByRole('checkbox')
  await user.click(screen.getByRole('button', { name: 'Tandai semua selesai' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(recordedWrites[0]?.value).toHaveLength(all.length)
})
