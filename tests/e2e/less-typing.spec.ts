import { expect, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'

test.beforeEach(async ({ page }) => {
  await useSampleServer(page)
  await signIn(page)
})

test('a weight is corrected with the buttons, faster while they are held', async ({
  page,
}) => {
  await page.goto('/health')
  await page.getByRole('button', { name: 'Catat berat' }).click()
  const weight = page.getByLabel('Berat (kg)', { exact: true })
  const start = Number((await weight.inputValue()).replace(',', '.'))
  const more = page.getByRole('button', { name: 'Tambah Berat (kg)' })
  await more.click()
  await expect(weight).toHaveValue(String((start * 10 + 1) / 10).replace('.', ','))
  await more.click({ delay: 1200 })
  const held = Number((await weight.inputValue()).replace(',', '.'))
  expect(held).toBeGreaterThan(start + 0.3)
  await weight.click()
  await page.keyboard.type('71,5')
  await expect(weight).toHaveValue('71,5')
})

test('the exercise session fits the screen and goes on by itself', async ({
  page,
}, testInfo) => {
  await page.goto('/health/exercise')
  await page.getByRole('button', { name: /^(Mulai|Lanjut) olahraga$/ }).click()
  const timer = page.getByRole('timer')
  await expect(timer).toBeInViewport()
  const start = await timer.textContent()
  await expect(timer).not.toHaveText(start ?? '')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'session')
  await page.getByRole('button', { name: 'Selesai, lanjut' }).click()
  await expect(page.getByText('Istirahat, berikutnya')).toBeVisible()
})

test('a common reminder needs no typing', async ({ page }, testInfo) => {
  await page.goto('/calendar/reminders')
  await page.getByRole('button', { name: 'Tambah pengingat' }).click()
  await expectToFit(page, testInfo, 'reminder-picks')
  await page.getByRole('button', { name: 'Bayar listrik' }).click()
  await expect(page.getByLabel('Ingatkan soal apa?')).toHaveValue('Bayar listrik')
  await expect(page.getByRole('radio', { name: 'Tiap bulan' })).toBeChecked()
})
