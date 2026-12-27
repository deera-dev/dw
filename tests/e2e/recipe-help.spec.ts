import { expect, test } from '@playwright/test'
import {
  expectLargeTargets,
  expectToFit,
  signIn,
  toReply,
  useSampleServer,
} from './helpers'

const answer = {
  isFood: true,
  ingredients: [
    { name: 'Kacang panjang', amount: '1 ikat' },
    { name: 'Jagung manis', amount: '1 buah' },
    { name: 'Asam jawa', amount: 'secukupnya' },
  ],
  steps: ['Rebus jagung sampai empuk.', 'Masukkan sayur dan bumbu, masak sampai matang.'],
}

test('a menu without a recipe is filled in and can be checked', async ({
  page,
}, testInfo) => {
  await useSampleServer(page)
  await page.route('**/functions/v1/ask-claude', (route) =>
    route.fulfill({
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
      },
      json: toReply(answer),
    }),
  )
  await signIn(page)
  await page.goto('/meals/shopping')
  await page.getByRole('button', { name: /^Isi bahan / }).click()
  await expect(page.getByLabel('Bahan', { exact: true })).toHaveValue(
    /Kacang panjang 1 ikat/,
  )
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'filled-recipe')
})
