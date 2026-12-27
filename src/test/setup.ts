import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { fakeSupabase } from './fake-supabase'

vi.mock('@/lib/supabase', () => ({ supabase: fakeSupabase }))

configure({ asyncUtilTimeout: 5000 })

window.scrollTo = () => undefined

afterEach(() => {
  cleanup()
  localStorage.clear()
})
