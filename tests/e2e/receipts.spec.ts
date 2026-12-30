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
  items: [],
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
    return route.fulfill({
      headers: HEADERS,
      json: toReply({ transactions: [lunch], display: null }),
    })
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
  await expect(sheet).toContainText('Tanggal berapa?')
  const picture = Buffer.from(
    sent[0]?.messages[0]?.content[0]?.source?.data ?? '',
    'base64',
  )
  expect([...picture.subarray(0, 2)]).toEqual(JPEG_START)
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-review')

  await page.getByRole('button', { name: 'Tutup' }).click()
  await expect(page.getByText('1 catatan dari foto belum disimpan')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-waiting')
  await page.getByRole('button', { name: 'Lihat' }).click()
  await sheet.getByRole('button', { name: 'Hari ini' }).click()
  await sheet.getByRole('button', { name: 'Dompet' }).click()
  await sheet.getByRole('button', { name: 'Belanja' }).click()
  await expect(page.getByText('Tersimpan: Warung Contoh, -Rp48.500')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-saved')
})

test('a clear receipt is saved at once, and its prices can be changed', async ({
  page,
  browser,
}, testInfo) => {
  const buffer = await drawReceipt(browser)
  const item = { listName: null, quantity: 1, unit: 'piece' }
  const shop = {
    ...lunch,
    merchant: 'Toko Contoh',
    account: 'Rekening contoh',
    category: 'Belanja',
    date: new Date().toLocaleDateString('sv'),
    items: [
      { ...item, name: 'Telur Ayam 10 Butir', listName: 'Telur', total: 20_500 },
      { ...item, name: 'Mi Goreng Contoh 85 g', quantity: 5, total: 15_500 },
      { ...item, name: 'Apel Merah', quantity: 0.532, unit: 'kg', total: 12_500 },
    ],
    parts: [],
  }
  await useSampleServer(page)
  await page.route('**/functions/v1/ask-claude', (route) =>
    route.fulfill({
      headers: HEADERS,
      json: toReply({ transactions: [shop], display: null }),
    }),
  )
  await page.route('**/money_entries?*source_key*', (route) =>
    route.fulfill({ headers: HEADERS, json: [] }),
  )
  await page.route('**/rpc/record_money_entry', (route) =>
    route.fulfill({ headers: HEADERS, json: { entry_id: 'sample', status: 'recorded' } }),
  )
  await page.route('**/rpc/record_receipt_items', (route) =>
    route.fulfill({ headers: HEADERS, json: null }),
  )
  await signIn(page)
  await page
    .getByLabel('Foto')
    .setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer })
  await expect(page.getByText('Tersimpan: Toko Contoh, -Rp48.500')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-at-once')
  await page.getByRole('button', { name: 'Ubah' }).click()
  const prices = page.getByRole('region', { name: 'Harga barangnya ikut disimpan' })
  await expect(prices).toContainText('5 buah, Rp3.100 per buah')
  await expect(prices).toContainText('0,532 kg, Rp23.496 per kg')
  await prices.getByRole('button', { name: 'Buang Mi Goreng Contoh 85 g' }).click()
  await expect(prices).not.toContainText('Mi Goreng')
  await prices.scrollIntoViewIfNeeded()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'receipt-prices')
})
