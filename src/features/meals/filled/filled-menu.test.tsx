import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays, toDateKey } from '@/shared/local-date'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const today = toDateKey(new Date())

const meal = (id: string, menu: string, filledAt: string | null, days = 0) => ({
  id,
  meal_date: addDays(today, days),
  meal_type: 'malam',
  menu_description: menu,
  recipe_id: null,
  created_by: 'first',
  filled_by_dw_at: filledAt,
})

const meals = [
  meal('soto', 'Soto', '2026-12-10T05:30:00Z'),
  meal('rawon', 'Rawon', '2026-12-10T05:30:00Z', 1),
  meal('bakso', 'Bakso', null, 2),
]

const show = (status: string, plans: unknown[] = meals) =>
  setTables({ profiles, meal_plans: plans, menu_automation: { status, needed: 3 } })

const made = (name: string) => recordedCalls.filter((call) => call.name === name)

beforeEach(() => setSignedIn(true))

test('shows what DW filled in and changes one menu with one tap', async () => {
  show('on')
  const { user } = renderApp('/meals')
  const panel = (await screen.findByText('Menu diisi DW')).closest('section')
  if (!panel) throw new Error('panel missing')
  expect(within(panel).getByText('Malam: Soto')).toBeVisible()
  expect(within(panel).queryByText('Malam: Bakso')).toBeNull()
  expect(screen.getByRole('button', { name: 'Soto Malam, diisi DW' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Ganti Rawon, Besok' }))
  await waitFor(() =>
    expect(made('swap_meal')).toEqual([{ name: 'swap_meal', args: { p_id: 'rawon' } }]),
  )
})

test.each([
  ['on', 'Jangan isi sendiri', false],
  ['off', 'Isi sendiri lagi', true],
])('while it is %s, one button turns that around', async (status, name, isOn) => {
  show(status)
  const { user } = renderApp('/meals')
  await user.click(await screen.findByRole('button', { name }))
  await waitFor(() =>
    expect(made('set_menu_filling')).toEqual([
      { name: 'set_menu_filling', args: { p_is_on: isOn } },
    ]),
  )
})

test('asks for three dishes by tapping while it knows too few', async () => {
  show('needs_dishes', [])
  const { user } = renderApp('/meals')
  const use = await screen.findByRole('button', { name: 'Pakai masakan ini' })
  for (const name of ['Pecel', 'Rendang', 'Capcay', 'Sop ayam']) {
    expect(use).toBeDisabled()
    await user.click(screen.getByRole('button', { name }))
    if (name === 'Rendang')
      await user.click(screen.getByRole('button', { name: 'Pecel' }))
  }
  await user.click(use)
  await waitFor(() => expect(made('set_menu_filling')).toHaveLength(1))
  expect(recordedWrites).toEqual([
    {
      table: 'recipes',
      action: 'insert',
      value: ['Rendang', 'Capcay', 'Sop ayam'].map((name) => ({
        name,
        created_by: 'first',
      })),
    },
  ])
})

test('says nothing when they planned everything themselves', async () => {
  show('on', [meal('bakso', 'Bakso', null)])
  renderApp('/meals')
  await screen.findByRole('button', { name: 'Bakso Malam' })
  expect(screen.queryByText('Menu diisi DW')).toBeNull()
})
