import { notifyManager } from '@tanstack/react-query'
import { act, configure } from '@testing-library/react-native'

jest.mock('../shared/lib/supabase', () => ({
  supabase: require('./fakeSupabase').fakeSupabase,
}))
jest.mock('../shared/lib/notifications', () => ({}))
jest.mock('../features/map/screens/MapScreen', () => () => null)
jest.mock('../app/LocationSharing', () => () => null)
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
)

notifyManager.setNotifyFunction((notify) => {
  act(notify)
})

configure({ asyncUtilTimeout: 5000 })
