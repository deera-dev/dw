import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { useAuthStore } from '../shared/auth/authStore'
import { setTables } from '../test/fakeSupabase'
import { profiles, session } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

beforeEach(() => {
  setTables({ profiles })
})

test('asks for a name and a password when nobody is signed in', () => {
  useAuthStore.setState({ session: null, loading: false, error: null })
  renderApp()
  expect(screen.getByLabelText('Nama')).toBeOnTheScreen()
  expect(screen.getByLabelText('Kata sandi')).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Masuk' })).toBeOnTheScreen()
})

describe('signed in', () => {
  beforeEach(() => {
    useAuthStore.setState({ session, loading: false, error: null })
  })

  test.each(['Uang', 'Makan', 'Kalender', 'Menu'])('opens the %s tab', async (tab) => {
    renderApp()
    fireEvent.press(await screen.findByRole('button', { name: new RegExp(tab) }))
    await waitFor(() =>
      expect(screen.getByRole('header', { name: tab })).toBeOnTheScreen(),
    )
  })

  test.each([
    ['Sehat', 'Badan'],
    ['Jalan-jalan', 'Belum ada rencana jalan-jalan.'],
    ['Riwayat', /Belum ada riwayat/],
    ['Pengaturan', 'Keluar'],
  ])('opens %s from the menu', async (item, content) => {
    renderApp()
    fireEvent.press(await screen.findByRole('button', { name: /Menu/ }))
    fireEvent.press(await screen.findByRole('button', { name: item }))
    expect(await screen.findByText(content)).toBeOnTheScreen()
  })
})
