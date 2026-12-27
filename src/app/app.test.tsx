import { screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

beforeEach(() => {
  setTables({ profiles })
  setSignedIn(true)
})

test.each(['Uang', 'Lainnya'])('opens the %s tab', async (tab) => {
  const { user } = renderApp()
  await user.click(await screen.findByRole('link', { name: tab }))
  expect(await screen.findByRole('heading', { name: tab })).toBeVisible()
})

test('signing out leads back to the login page', async () => {
  const { user } = renderApp('/menu')
  await user.click(await screen.findByRole('button', { name: 'Keluar' }))
  expect(await screen.findByLabelText('Kata sandi')).toBeVisible()
})

test('an unknown address leads back to the first page', async () => {
  const { user } = renderApp('/unknown')
  await user.click(await screen.findByRole('link', { name: 'Ke Beranda' }))
  expect(await screen.findByText('Sisa uang')).toBeVisible()
})
