import { expect, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'

test('a wish in the note box is answered and can still be bought', async ({
  page,
}, testInfo) => {
  await useSampleServer(page)
  await signIn(page)
  await page.getByLabel('Tanya atau catat').fill('mau beli bensin 480 ribu')
  await page.getByLabel('Tanya atau catat').press('Enter')
  await expect(page.getByText(/^Tunggu 1\s/)).toBeVisible()
  await page.getByText('Hitungannya').click()
  await expect(page.getByText('Yang bisa dipakai')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'answer')

  await page.getByRole('button', { name: 'Tetap beli' }).click()
  await expect(page.getByRole('dialog')).toContainText('ambil dari mana?')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'buy-form')
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByText(/^Tunggu 1\s/)).toBeVisible()
  await page.goBack()
  await expect(page.getByText('Sisa uang', { exact: true })).toBeVisible()
})
