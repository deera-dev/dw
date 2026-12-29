import { expect, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'

test.beforeEach(async ({ page }) => {
  const noon = new Date()
  noon.setHours(11, 0, 0, 0)
  await page.clock.setFixedTime(noon)
  await useSampleServer(page)
  await signIn(page)
})

for (const [name, path, text] of [
  ['home', '/', 'Mau order apa buat makan siang?'],
  ['menu', '/meals', 'Menu diisi DW'],
  ['plan', '/money/plan', 'Uangnya udah dibagi DW'],
  ['shopping', '/meals/shopping', 'Barang rutin'],
] as const) {
  test(`what DW prepared fits on ${name}`, async ({ page }, testInfo) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: text })).toBeVisible()
    await expectLargeTargets(page)
    await expectToFit(page, testInfo, `ahead-${name}`)
  })
}
