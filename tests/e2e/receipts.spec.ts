import { type Browser, expect, test } from '@playwright/test'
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

const JPEG_START = [0xff, 0xd8]

async function drawReceipt(browser: Browser): Promise<Buffer> {
  const page = await browser.newPage()
  await page.setContent(`<main style="width:300px;font:16px monospace;color:#111">
    <h1 style="font-size:20px">WARUNG CONTOH</h1>
    <p>Nasi goreng 30.000<br>Es teh x2 14.000<br>Pajak 4.500</p>
    <b>TOTAL 48.500</b></main>`)
  const picture = await page.locator('main').screenshot()
  await page.close()
  return picture
}

const lunch = {
  direction: 'out',
  isFinished: true,
  merchant: 'Warung Contoh',
  printedTotal: '48.500',
  amount: 48_500,
  parts: [30_000, 14_000, 4_500],
  date: null,
  time: null,
  account: null,
  toAccount: null,
  category: null,
  unsure: [],
}

test('a receipt is read, checked and saved', async ({ page, browser }, testInfo) => {
  const buffer = await drawReceipt(browser)
  await useSampleServer(page)
  const sent: { messages: { content: { source?: { data: string } }[] }[] }[] = []
  await page.route('**/functions/v1/ask-claude', (route) => {
    if (route.request().method() === 'POST') sent.push(route.request().postDataJSON())
    return route.fulfill({ headers: HEADERS, json: toReply({ transactions: [lunch] }) })
  })
  await page.route('**/money_entries?*source_key*', (route) =>
    route.fulfill({ headers: HEADERS, json: [] }),
  )
  await page.route('**/rpc/record_money_entry', (route) =>
    route.fulfill({ headers: HEADERS, json: { entry_id: 'sample', status: 'recorded' } }),
  )
  await signIn(page)
  await expect(page.getByText('Foto', { exact: true })).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-button')

  await page
    .getByLabel('Foto')
    .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer })
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Rp48.500')
  await expect(sheet.getByAltText('Foto struk')).toBeVisible()
  await expect(sheet).toContainText('Tanggalnya tidak jelas')
  const picture = Buffer.from(
    sent[0]?.messages[0]?.content[0]?.source?.data ?? '',
    'base64',
  )
  expect([...picture.subarray(0, 2)]).toEqual(JPEG_START)
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-review')

  await page.getByRole('button', { name: 'Tutup' }).click()
  await expect(page.getByText('1 transaksi dari foto belum disimpan')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-waiting')
  await page.getByRole('button', { name: 'Lihat' }).click()
  await sheet.getByRole('radio').first().check({ force: true })
  await sheet.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Tersimpan: Uang keluar, Rp48.500')).toBeVisible()
  await expectToFit(page, testInfo, 'receipt-saved')
})
