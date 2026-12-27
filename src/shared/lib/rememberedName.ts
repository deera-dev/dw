import AsyncStorage from '@react-native-async-storage/async-storage'

const NAME_KEY = 'dw_remembered_name'
const NAME_AND_PASSWORD_KEY = 'dw_remembered_login'

export async function saveRememberedName(name: string) {
  await AsyncStorage.setItem(NAME_KEY, name)
}

export async function loadRememberedName(): Promise<string | null> {
  return AsyncStorage.getItem(NAME_KEY)
}

export async function clearRememberedName() {
  await AsyncStorage.removeItem(NAME_KEY)
}

function readName(saved: string): string | null {
  try {
    const { username } = JSON.parse(saved)
    return typeof username === 'string' ? username : null
  } catch {
    return null
  }
}

export async function removeStoredPassword() {
  const saved = await AsyncStorage.getItem(NAME_AND_PASSWORD_KEY)
  if (saved === null) return
  const name = readName(saved)
  if (name) await saveRememberedName(name)
  await AsyncStorage.removeItem(NAME_AND_PASSWORD_KEY)
}
