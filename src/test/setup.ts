import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { forgetListChoices } from '@/shared/ui/list-choices'
import { dismissSaved } from '@/shared/ui/saved-notice'
import { fakeSupabase } from './fake-supabase'

vi.mock('@/lib/supabase', () => ({ supabase: fakeSupabase }))

configure({ asyncUtilTimeout: 5000 })

window.scrollTo = () => undefined
window.matchMedia = (media) =>
  Object.assign(new EventTarget(), {
    media,
    matches: false,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
  })

afterEach(() => {
  cleanup()
  localStorage.clear()
  forgetListChoices()
  dismissSaved()
})
