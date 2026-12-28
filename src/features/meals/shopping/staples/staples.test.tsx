import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const staple = (title: string, patch = {}) => ({
  title,
  lastBought: null,
  lastsDays: null,
  isOnList: false,
  ...patch,
})

function show(path: string, rows: unknown[] = [], ask: string | null = null) {
  setTables({
    profiles,
    shopping_items: rows,
    staples_overview: {
      staples: [
        staple('Galon', { lastBought: '2026-12-01', lastsDays: 7 }),
        staple('Susu', { isOnList: true }),
      ],
      ask,
    },
  })
  return renderApp(path)
}

const calls = (name: string) =>
  recordedCalls.filter((call) => call.name === name).map(({ args }) => args)

beforeEach(() => setSignedIn(true))

test('one tap says that something is out, bought or still there', async () => {
  const { user } = show('/meals/shopping')
  expect(await screen.findByText(/^Biasanya habis 7 hari, terakhir beli/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Susu habis' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Galon habis' }))
  await user.click(screen.getByRole('button', { name: 'Susu masih ada' }))
  await user.click(screen.getByRole('button', { name: 'Susu baru dibeli' }))
  await waitFor(() =>
    expect(calls('answer_staple')).toEqual([
      { p_title: 'Galon', p_sign: 'out' },
      { p_title: 'Susu', p_sign: 'still' },
      { p_title: 'Susu', p_sign: 'bought' },
    ]),
  )
})

test('things are chosen by tapping, and own ones can be added', async () => {
  const { user } = show('/meals/shopping')
  await user.click(await screen.findByRole('button', { name: 'Atur barang rutin' }))
  await user.click(screen.getByRole('button', { name: 'Galon', pressed: true }))
  await user.click(screen.getByRole('button', { name: 'Beras', pressed: false }))
  const other = screen.getByLabelText('Barang lain')
  await user.type(other, 'Popok')
  const form = other.closest('form')
  if (!form) throw new Error('form missing')
  await user.click(within(form).getByRole('button'))
  await waitFor(() => expect(other).toHaveValue(''))
  expect(calls('track_staple')).toEqual([
    { p_title: 'Galon', p_is_tracked: false },
    { p_title: 'Beras', p_is_tracked: true },
    { p_title: 'Popok', p_is_tracked: true },
  ])
})

test.each(['/', '/meals/shopping'])('asks its question on %s', async (path) => {
  const { user } = show(path, [], 'Galon')
  const question = (await screen.findByText('Galon masih ada?')).closest('section')
  if (!question) throw new Error('question missing')
  await user.click(within(question).getByRole('button', { name: 'Habis' }))
  await waitFor(() =>
    expect(calls('answer_staple')).toEqual([{ p_title: 'Galon', p_sign: 'out' }]),
  )
})

test('taking off what DW added means that it is still at home', async () => {
  const row = {
    id: 'galon',
    title: 'Galon',
    is_done: false,
    cleared_at: null,
    filled_by_dw_at: '2026-12-08T05:30:00Z',
  }
  const { user } = show('/meals/shopping', [row])
  expect(await screen.findByText('Biasanya sekarang habis')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Ubah Galon' }))
  await user.click(await screen.findByRole('button', { name: /^Hapus/ }))
  const sure = screen.queryAllByRole('button', { name: /^(Hapus|Ya)/ }).at(-1)
  if (calls('answer_staple').length === 0 && sure) await user.click(sure)
  await waitFor(() =>
    expect(calls('answer_staple')).toEqual([{ p_title: 'Galon', p_sign: 'still' }]),
  )
})
