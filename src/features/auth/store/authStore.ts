import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { describeLoginError } from '../../../shared/lib/describeError'
import { clearPushToken, registerPushToken } from '../../../shared/lib/notifications'
import { removeStoredPassword } from '../../../shared/lib/rememberedName'
import { supabase } from '../../../shared/lib/supabase'
import { messages } from '../../../shared/messages'

type AuthState = {
  session: Session | null
  loading: boolean
  error: string | null
  init: () => void
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const SESSION_TIMEOUT_MS = 8000

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  loading: true,
  error: null,

  init: () => {
    removeStoredPassword().catch(() => {})
    const timeout = new Promise<'timeout'>((resolve) =>
      setTimeout(() => resolve('timeout'), SESSION_TIMEOUT_MS),
    )

    Promise.race([supabase.auth.getSession(), timeout])
      .then(async (result) => {
        if (result === 'timeout') {
          await AsyncStorage.clear().catch(() => {})
          set({
            loading: false,
            error: messages.errors.sessionExpired,
          })
          return
        }
        const { data, error } = result
        if (error) {
          set({ loading: false, error: describeLoginError(error) })
          return
        }
        set({ session: data.session, loading: false })
        if (data.session) registerPushToken(data.session.user.id)
      })
      .catch((e: unknown) => {
        set({ loading: false, error: describeLoginError(e) })
      })
    supabase.auth.onAuthStateChange((event, session) => {
      set({ session })
      if (event === 'SIGNED_IN' && session) registerPushToken(session.user.id)
    })
  },

  signIn: async (email, password) => {
    set({ error: null })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) set({ error: describeLoginError(error) })
  },

  signOut: async () => {
    const userId = (await supabase.auth.getSession()).data.session?.user.id
    if (userId) await clearPushToken(userId).catch(() => {})
    await supabase.auth.signOut()
  },
}))
