import { expect, type Page, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'

const NOTE = 'Tanya atau catat'

test.beforeEach(async ({ page }) => {
  await useSampleServer(page)
  await page.route('**/rpc/record_money_entry', (route) =>
    route.fulfill({
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
      },
      json: { entry_id: 'sample', status: 'recorded' },
    }),
  )
  await signIn(page)
})

async function write(page: Page, note: string) {
  await page.getByLabel(NOTE).fill(note)
  await page.getByLabel(NOTE).press('Enter')
}

test('water is saved at once with a way back', async ({ page }, testInfo) => {
  await write(page, 'minum 2 gelas')
  await expect(page.getByText('Tersimpan: Minum, 2 gelas')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'note-saved')
  await page.getByRole('button', { name: 'Batalkan' }).click()
  await expect(page.getByText('Dibatalkan')).toBeVisible()
})

test('only what is missing is asked, with a tap', async ({ page }, testInfo) => {
  await write(page, 'minum 2 gelas, parkir motor 5 ribu')
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Rp5.000')
  await expect(sheet).toContainText('Masuk kategori apa?')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'note-question')
  await sheet.getByRole('button', { name: 'Dompet' }).click()
  await sheet.getByRole('button', { name: 'Bensin' }).click()
  await expect(page.getByText('Tersimpan: Parkir motor, -Rp5.000')).toBeVisible()
  await expect(sheet).toBeHidden()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'note-both-saved')

  await page.getByRole('button', { name: 'Ubah' }).click()
  await expect(page.getByLabel('Jumlah')).toHaveValue('5.000')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'note-change')
  await page.goBack()
  await expect(sheet).toBeHidden()
  await expect(page.getByText('Tersimpan: Parkir motor, -Rp5.000')).toBeVisible()
})
