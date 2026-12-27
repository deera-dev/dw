import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { describeLoginError } from '@/shared/describe-error'

const LONGEST_WAIT_MS = 8000

type SessionState = {
  session: Session | null
  loading: boolean
  start: () => () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

export const useSessionStore = create<SessionState>((set) => ({
  session: null,
  loading: true,

  start: () => {
    const giveUp = setTimeout(() => set({ loading: false }), LONGEST_WAIT_MS)
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      clearTimeout(giveUp)
      set({ session, loading: false })
    })
    return () => {
      clearTimeout(giveUp)
      data.subscription.unsubscribe()
    }
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? describeLoginError(error) : null
  },

  signOut: async () => {
    await supabase.auth.signOut({ scope: 'local' })
  },
}))

export function useUserId(): string | undefined {
  return useSessionStore((state) => state.session?.user.id)
}
