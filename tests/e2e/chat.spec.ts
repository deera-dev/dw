import { expect, type Page, test } from '@playwright/test'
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

const empty = { mood: 'happy', rows: [], items: [], move: null }

async function answerWith(page: Page, answer: object) {
  await page.route('**/functions/v1/ask-claude', (route) =>
    route.fulfill({ headers: HEADERS, json: toReply({ ...empty, ...answer }) }),
  )
}

test.beforeEach(async ({ page }) => {
  await useSampleServer(page)
  await signIn(page)
})

test('a question on the home page is answered in the chat', async ({
  page,
}, testInfo) => {
  await answerWith(page, {
    who: 'jejen',
    say: ['Besok ada dua, makan malamnya juga udah ada!'],
    rows: [
      { label: '09.00', value: 'Bayar internet' },
      { label: '13.00', value: 'Servis AC' },
      { label: 'Malam', value: 'Sayur asem, tempe goreng' },
    ],
  })
  await page.getByLabel('Tanya atau catat').fill('besok jam 9 sama jam 13 ada apa ya?')
  await page.getByLabel('Tanya atau catat').press('Enter')
  await expect(page.getByText('Servis AC')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'chat-question')

  await page.reload()
  await expect(page.getByText('Servis AC')).toBeVisible()
  await page.getByRole('button', { name: 'Hapus obrolan' }).click()
  await page.getByRole('button', { name: 'Hapus', exact: true }).click()
  await expect(page.getByText('Servis AC')).toBeHidden()
  await expectToFit(page, testInfo, 'chat-empty')
})

test('what has to be checked waits for a press', async ({ page }, testInfo) => {
  await answerWith(page, {
    who: 'joji',
    mood: 'calm',
    say: ['Cek dulu, baru aku simpan.'],
    items: [
      {
        kind: 'exercise',
        quote: 'lari sejam',
        isPartner: false,
        activity: 'lari',
        minutes: 60,
      },
      { kind: 'note', quote: 'tadi ketemu teman lama' },
    ],
  })
  await page.goto('/chat')
  await page.getByLabel('Tanya atau catat').fill('lari sejam, tadi ketemu teman lama')
  await page.getByLabel('Tanya atau catat').press('Enter')
  await expect(page.getByText('60 menit')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'chat-items')
  await page.getByRole('button', { name: 'Ubah' }).click()
  await expect(page.getByRole('dialog')).toContainText('tadi ketemu teman lama')
  await expectToFit(page, testInfo, 'chat-items-open')
})

test('a purchase shows the verdict of the plan', async ({ page }, testInfo) => {
  await page.goto('/chat')
  await page.getByLabel('Tanya atau catat').fill('boleh beli bensin 480 ribu?')
  await page.getByLabel('Tanya atau catat').press('Enter')
  await expect(page.getByRole('link', { name: 'Buka pilihannya' })).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'chat-purchase')
})
