import { screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedLogins, refuseLogin, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

beforeEach(() => {
  setTables({ profiles })
  setSignedIn(false)
})

test('signs in with the chosen name and remembers it without the password', async () => {
  const { user } = renderApp()
  await user.click(await screen.findByRole('radio', { name: 'Wulan' }))
  await user.type(screen.getByLabelText('Kata sandi'), 'rahasia')
  await user.click(screen.getByRole('button', { name: 'Masuk' }))
  expect(await screen.findByText('Sisa uang')).toBeVisible()
  expect(recordedLogins).toEqual([{ email: 'wulan@deera.id', password: 'rahasia' }])
  expect(Object.values(localStorage)).toEqual(['wulan'])
})

test('asks who is signing in before anything is sent', async () => {
  const { user } = renderApp()
  await user.type(await screen.findByLabelText('Kata sandi'), 'rahasia')
  await user.click(screen.getByRole('button', { name: 'Masuk' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih Denny atau Wulan.')
  expect(recordedLogins).toEqual([])
})

test('says plainly that the password is wrong', async () => {
  refuseLogin('invalid_credentials')
  const { user } = renderApp()
  await user.click(await screen.findByRole('radio', { name: 'Denny' }))
  await user.type(screen.getByLabelText('Kata sandi'), 'salah')
  await user.click(screen.getByRole('button', { name: 'Masuk' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Kata sandi salah.')
})
