import { expect, test } from '@playwright/test'
import {
  answerWith,
  expectLargeTargets,
  expectToFit,
  signIn,
  useSampleServer,
} from './helpers'
import { shutDocuments } from './sample-documents'

test.beforeEach(async ({ page }) => {
  await useSampleServer(page)
  await signIn(page)
  await page.goto('/documents')
})

test('a card opens in one tap and fits the screen', async ({ page }, testInfo) => {
  await page.getByRole('button', { name: 'KTP 2 foto' }).click()
  const front = page.getByRole('img', { name: 'KTP Denny, halaman 1' })
  await expect(front).toBeVisible()
  await expect
    .poll(() => front.evaluate((picture: HTMLImageElement) => picture.naturalWidth))
    .toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Kirim atau simpan' })).toBeEnabled()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'document')
})

test('a PDF is drawn inside DW', async ({ page }, testInfo) => {
  const refused: string[] = []
  page.on('console', (line) => {
    if (line.type() === 'error') refused.push(line.text())
  })
  await page.getByRole('button', { name: 'KK PDF' }).click()
  const sheet = page.getByRole('img', { name: 'KK, halaman 1' })
  await expect
    .poll(() =>
      sheet.evaluate((canvas: HTMLCanvasElement) => {
        const { width, height } = canvas
        const pixels = canvas.getContext('2d')?.getImageData(0, 0, width, height).data
        return pixels?.some((value, index) => index % 4 === 0 && value < 80) ?? false
      }),
    )
    .toBe(true)
  expect(refused).toEqual([])
  await expectToFit(page, testInfo, 'document-pdf')
})

test('a big photo is made smaller before it is sent', async ({ page }, testInfo) => {
  const photo = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(4000, 2500)
    const context = canvas.getContext('2d')
    context?.fillRect(0, 0, 2000, 2500)
    const blob = await canvas.convertToBlob({ type: 'image/png' })
    return [...new Uint8Array(await blob.arrayBuffer())]
  })
  const sent = page.waitForRequest(
    (request) => request.method() === 'POST' && request.url().includes('/storage/v1/'),
  )
  await page.getByRole('button', { name: 'Tambah dokumen' }).click()
  await page.getByLabel('Pilih foto atau PDF').setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(photo),
  })
  await expect(page.getByText('Foto 1')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'document-form')
  await page.getByRole('button', { name: 'Paspor' }).click()
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  expect((await sent).url()).toMatch(/\/documents\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/)
  await expect(page.getByText('Tersimpan')).toBeVisible()
})

test('the back button closes the document, then the page', async ({ page }) => {
  await page.getByRole('button', { name: 'KK PDF' }).click()
  await page.getByRole('button', { name: 'Ubah', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Ubah dokumen' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Dokumen', level: 1 })).toBeVisible()
})

test('the PIN stands in front of a document', async ({ page }, testInfo) => {
  await answerWith(page, 'document_access', shutDocuments)
  await answerWith(page, 'unlock_documents', 'wrong')
  await page.reload()
  await page.getByRole('button', { name: 'KTP 2 foto' }).click()
  const field = page.getByLabel('PIN dokumen')
  await expect(field).toBeFocused()
  await field.pressSequentially('274951')
  await expect(page.getByText('PIN salah.')).toBeVisible()
  await expect(field).toHaveValue('')
  await field.pressSequentially('2749')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'document-pin')
  await page.getByRole('button', { name: 'Lupa PIN' }).click()
  await expect(page.getByLabel('Kata sandi DW')).toBeVisible()
  await expectToFit(page, testInfo, 'document-pin-forgotten')
})

test('the PIN is changed from the documents page', async ({ page }, testInfo) => {
  await page.getByRole('button', { name: 'Ganti PIN' }).click()
  await expect(page.getByLabel('PIN sekarang')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'document-pin-change')
})
