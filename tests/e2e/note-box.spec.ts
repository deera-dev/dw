import { expect, type Page, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'

const NOTE = 'Catat apa aja'

test.beforeEach(async ({ page }) => {
  await useSampleServer(page)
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

test('several notes are shown before they are saved', async ({ page }, testInfo) => {
  await write(page, 'belanja sayur 85 ribu, ingetin bayar arisan besok jam 9')
  await expect(page.getByRole('dialog')).toContainText('Rp85.000')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'note-review')
  await page.getByRole('button', { name: 'Ubah belanja sayur' }).click()
  await expect(page.getByLabel('Jumlah')).toHaveValue('85.000')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'note-review-open')
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByLabel(NOTE)).toHaveValue(/belanja sayur/)
})

test('a note that is not clear is still there after a reload', async ({
  page,
}, testInfo) => {
  await write(page, 'tadi ketemu Bu Contoh di pasar, titip salam')
  await expect(page.getByRole('alert')).toBeVisible()
  await expectToFit(page, testInfo, 'note-unclear')
  await page.reload()
  await expect(page.getByLabel(NOTE)).toHaveValue(/titip salam/)
})

test('an answer of the AI is shown before it is saved', async ({ page }, testInfo) => {
  const items = [
    {
      kind: 'exercise',
      quote: 'lari sejam',
      isPartner: false,
      activity: 'lari',
      minutes: 60,
    },
    { kind: 'trip', quote: 'mau ke kota contoh', destination: 'kota contoh', date: null },
    { kind: 'unplaced', quote: 'tadi ketemu teman lama' },
  ]
  await page.route('**/functions/v1/file-note', (route) =>
    route.fulfill({
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
      },
      json: { items },
    }),
  )
  await write(page, 'lari sejam, mau ke kota contoh, tadi ketemu teman lama')
  await expect(page.getByRole('dialog')).toContainText('60 menit')
  await expect(page.getByRole('dialog')).toContainText('tadi ketemu teman lama')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'note-review-ai')
})
