import { expect, test } from '@playwright/test'
import { signIn, useSampleServer } from './helpers'

test('nothing shows under the save button of a long form', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 480 })
  await useSampleServer(page)
  await signIn(page)
  await page.getByRole('link', { name: 'Transaksi', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Transaksi baru' })
  const bar = sheet.getByRole('button', { name: 'Simpan', exact: true }).locator('..')
  await expect(bar).toBeVisible()
  await expect
    .poll(() => sheet.evaluate((form) => form.scrollHeight > form.clientHeight))
    .toBe(true)
  const barBottom = () =>
    bar.evaluate((element) => Math.round(element.getBoundingClientRect().bottom))
  await expect.poll(barBottom).toBe(480)
})
