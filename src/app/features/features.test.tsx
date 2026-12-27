import { screen, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { FEATURE_GROUPS, FEATURES } from './catalog'

beforeEach(() => {
  setTables({ profiles })
  setSignedIn(true)
})

test('Lainnya shows every feature in the open', async () => {
  renderApp('/menu')
  for (const { title, features } of FEATURE_GROUPS) {
    const group = await screen.findByRole('region', { name: title })
    for (const { title: name, words, to } of features) {
      expect(
        within(group).getByRole('link', { name: `${name} ${words}` }),
      ).toHaveAttribute('href', to)
    }
  }
})

test.each(FEATURES)('$to opens', async ({ to }) => {
  renderApp(to)
  expect(await screen.findByRole('heading', { level: 1 })).toBeVisible()
  expect(screen.queryByText('Halaman tidak ada')).toBeNull()
})
