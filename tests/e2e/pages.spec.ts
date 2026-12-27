import { expect, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'

test.beforeEach(async ({ page }) => {
  await useSampleServer(page)
})

test('the login page fits the screen', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(page.getByLabel('Kata sandi')).toBeVisible()
  await page.getByText('Wulan', { exact: true }).click()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'login')
})

const pages = [
  { name: 'home', path: '/', content: 'Bayar internet' },
  { name: 'money', path: '/money', content: 'Pasar dan sabun cuci' },
  { name: 'summary', path: '/money/summary', content: 'Paling banyak' },
  { name: 'accounts', path: '/money/accounts', content: 'Dompet' },
  { name: 'menu', path: '/menu', content: 'Keluar' },
]

for (const { name, path, content } of pages) {
  test(`the ${name} page fits the screen`, async ({ page }, testInfo) => {
    await signIn(page)
    await page.goto(path)
    await expect(page.getByText(content).first()).toBeVisible()
    await expectLargeTargets(page)
    await expectToFit(page, testInfo, name)
  })
}

test('the back button closes the form first, then the page', async ({
  page,
}, testInfo) => {
  await signIn(page)
  await page.getByRole('link', { name: 'Uang' }).click()
  await page.getByRole('button', { name: 'Catat transaksi' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByLabel('Jumlah').fill('25000')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'transaction-form')
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Uang' })).toBeVisible()
  await page.goBack()
  await expect(page.getByText('Sisa uang')).toBeVisible()
})
