import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useAuthStore } from '../shared/auth/authStore'
import { setTables } from '../test/fakeSupabase'
import { profiles, session } from '../test/fixtures'
import RootNavigator from './RootNavigator'

jest.mock('../shared/lib/supabase', () => ({
  supabase: require('../test/fakeSupabase').fakeSupabase,
}))
jest.mock('../shared/lib/notifications', () => ({}))
jest.mock('../features/map/screens/MapScreen', () => () => null)
jest.mock('./LocationSharing', () => () => null)
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
)

const metrics = {
  frame: { x: 0, y: 0, width: 360, height: 760 },
  insets: { top: 24, left: 0, right: 0, bottom: 0 },
}

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } })
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={client}>
        <RootNavigator />
      </QueryClientProvider>
    </SafeAreaProvider>,
  )
}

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
