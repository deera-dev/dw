import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { supabase } from './supabase'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

export type PushRegistration =
  'registered' | 'unsupported' | 'denied' | 'unavailable' | 'failed'

export async function registerPushToken(userId: string): Promise<PushRegistration> {
  if (!Device.isDevice) {
    return 'unsupported'
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync()
  let finalStatus = existingStatus
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync()
    finalStatus = status
  }
  if (finalStatus !== 'granted') return 'denied'

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    })
  }

  const projectId = Constants.expoConfig?.extra?.eas?.projectId
  if (!projectId) {
    return 'unavailable'
  }

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId })
    const { error } = await supabase
      .from('profiles')
      .update({ push_token: tokenResponse.data })
      .eq('id', userId)
    return error ? 'failed' : 'registered'
  } catch {
    return 'failed'
  }
}

export async function clearPushToken(userId: string) {
  await supabase.from('profiles').update({ push_token: null }).eq('id', userId)
}
