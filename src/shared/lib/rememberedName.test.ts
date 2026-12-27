import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  clearRememberedName,
  loadRememberedName,
  removeStoredPassword,
  saveRememberedName,
} from './rememberedName'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
)

beforeEach(async () => {
  await AsyncStorage.clear()
})

test('remembers and forgets the name', async () => {
  await saveRememberedName('someone')
  expect(await loadRememberedName()).toBe('someone')
  await clearRememberedName()
  expect(await loadRememberedName()).toBeNull()
})

test('keeps the name and removes the password an older version stored', async () => {
  await AsyncStorage.setItem(
    'dw_remembered_login',
    JSON.stringify({ username: 'someone', password: 'example' }),
  )
  await removeStoredPassword()
  expect(await loadRememberedName()).toBe('someone')
  expect(await AsyncStorage.getAllKeys()).toEqual(['dw_remembered_name'])
})

test('removes a damaged entry too', async () => {
  await AsyncStorage.setItem('dw_remembered_login', 'not json')
  await removeStoredPassword()
  expect(await AsyncStorage.getAllKeys()).toEqual([])
})
