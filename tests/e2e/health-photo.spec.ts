import { type Browser, expect, type Page, test } from '@playwright/test'
import {
  expectLargeTargets,
  expectToFit,
  signIn,
  toReply,
  useSampleServer,
} from './helpers'

const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
}

const pressure = {
  kind: 'pressure',
  systolic: 118,
  diastolic: 76,
  pulse: 70,
  isPulseShown: true,
  isClear: true,
}

async function drawMonitor(browser: Browser): Promise<Buffer> {
  const page = await browser.newPage()
  await page.setContent(`<main style="width:260px;font:bold 56px monospace;color:#111">
    <p style="margin:0">SYS 118<br>DIA 76<br>PUL 70</p></main>`)
  const picture = await page.locator('main').screenshot()
  await page.close()
  return picture
}

async function sendPicture(page: Page, browser: Browser, display: object) {
  const buffer = await drawMonitor(browser)
  await page.route('**/functions/v1/ask-claude', (route) =>
    route.fulfill({ headers: HEADERS, json: toReply({ transactions: [], display }) }),
  )
  await page.route('**/money_entries?*source_key*', (route) =>
    route.fulfill({ headers: HEADERS, json: [] }),
  )
  await signIn(page)
  await page
    .getByLabel('Foto')
    .setInputFiles({ name: 'monitor.png', mimeType: 'image/png', buffer })
}

test('a sharp reading is saved at once', async ({ page, browser }, testInfo) => {
  await useSampleServer(page)
  await sendPicture(page, browser, pressure)
  await expect(page.getByText(/^Tersimpan: Tensi, 118\/76/)).toBeVisible()
  await expect(page.getByRole('button', { name: /^Punya / })).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'reading-saved')
})

test('a figure that is not sharp is asked', async ({ page, browser }, testInfo) => {
  await useSampleServer(page)
  await sendPicture(page, browser, { ...pressure, systolic: null })
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByAltText('Foto alat ukur')).toBeVisible()
  await expect(sheet).toContainText('Angkanya kurang jelas. Berapa?')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'reading-asked')
  await sheet.getByRole('button', { name: 'Ketik angkanya' }).click()
  await expect(sheet.getByLabel('Atas (sistol)')).toHaveValue('')
  await sheet.getByLabel('Atas (sistol)').fill('118')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'reading-typed')
  await sheet.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText(/^Tersimpan: Tensi, 118\/76/)).toBeVisible()
})
