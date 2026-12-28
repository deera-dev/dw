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

const empty = { mood: 'happy', rows: [], items: [], changes: [], move: null }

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

test('what is clear is saved in the chat and can be changed', async ({
  page,
}, testInfo) => {
  await answerWith(page, {
    who: 'jejen',
    say: [],
    items: [
      {
        kind: 'exercise',
        quote: 'lari sejam',
        isPartner: false,
        activity: 'lari',
        minutes: 60,
      },
      {
        kind: 'money',
        quote: 'parkirnya habis 5 ribu',
        direction: 'out',
        amount: 5_000,
        label: 'parkirnya',
        account: null,
        date: new Date().toLocaleDateString('sv'),
      },
    ],
  })
  await page.goto('/chat')
  await page.getByLabel('Tanya atau catat').fill('lari sejam, parkirnya habis 5 ribu')
  await page.getByLabel('Tanya atau catat').press('Enter')
  await expect(page.getByText('60 menit')).toBeVisible()
  await expect(page.getByText('Masuk kategori apa?')).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'chat-items')
})

test('a purchase shows the verdict of the plan', async ({ page }, testInfo) => {
  await page.goto('/chat')
  await page.getByLabel('Tanya atau catat').fill('boleh beli bensin 480 ribu?')
  await page.getByLabel('Tanya atau catat').press('Enter')
  await expect(page.getByRole('link', { name: 'Buka pilihannya' })).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'chat-purchase')
})

test('a reminder is changed by writing it', async ({ page }, testInfo) => {
  await page.goto('/chat')
  await page.getByLabel('Tanya atau catat').fill('geser bayar internet ke tanggal 10')
  await page.getByLabel('Tanya atau catat').press('Enter')
  await expect(page.getByText('Siap, udah aku ubah.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Batalkan' })).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'chat-change')
})
