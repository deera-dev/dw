import { expect, test } from '@playwright/test'
import {
  expectLargeTargets,
  expectNothingCovered,
  expectToFit,
  signIn,
  useSampleServer,
} from './helpers'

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
  { name: 'plan', path: '/money/plan', content: 'Sewa rumah' },
  { name: 'pocket', path: '/money/plan/food', content: 'Pasar dan sabun cuci' },
  { name: 'ask', path: '/money/ask', content: 'Mau beli apa?' },
  { name: 'review', path: '/money/review', content: 'Toko Sinar' },
  { name: 'missed', path: '/money/missed', content: 'Nggak ada yang kelewat' },
  {
    name: 'question',
    path: '/money/question?purchase=11111111-1111-4111-8111-111111111111',
    content: 'Makasih',
  },
  { name: 'summary', path: '/money/summary', content: 'Paling banyak' },
  { name: 'accounts', path: '/money/accounts', content: 'Dompet' },
  { name: 'automation', path: '/money/automation', content: 'Yang sudah hafal' },
  { name: 'meals', path: '/meals', content: 'Belum ada menu' },
  { name: 'shopping', path: '/meals/shopping', content: 'Telur satu papan' },
  { name: 'recipes', path: '/meals/recipes', content: 'Tempe goreng' },
  { name: 'recipe', path: '/meals/recipes/r1', content: 'Cara masak' },
  { name: 'calendar', path: '/calendar', content: 'Bayar internet' },
  { name: 'reminders', path: '/calendar/reminders', content: 'Vitamin' },
  { name: 'dates', path: '/calendar/dates', content: 'Hari jadi' },
  { name: 'mail', path: '/mail', content: 'Perlu dijawab' },
  { name: 'health', path: '/health', content: 'Tensi' },
  { name: 'exercise', path: '/health/exercise', content: 'Pemanasan' },
  { name: 'pregnancy', path: '/health/pregnancy', content: 'Kontak darurat' },
  { name: 'travel', path: '/travel', content: 'Kota contoh' },
  { name: 'travel-plan', path: '/travel/trip', content: 'Pesan penginapan' },
  { name: 'places', path: '/travel/places', content: 'Pantai contoh' },
  { name: 'notes', path: '/notes', content: 'Titip salam' },
  { name: 'errands', path: '/errands', content: 'Beli galon' },
  { name: 'facts', path: '/facts', content: 'STNK motor' },
  { name: 'documents', path: '/documents', content: 'Buku nikah' },
  { name: 'map', path: '/map', content: 'Warung contoh' },
  { name: 'history', path: '/history', content: 'Menambah resep' },
  { name: 'settings', path: '/settings', content: 'Pilih yang dikabarin' },
  { name: 'notifications', path: '/settings/notifications', content: 'Jam tenang' },
  { name: 'menu', path: '/menu', content: 'Keluar' },
  { name: 'search', path: '/search?q=bayar', content: 'Bayar internet' },
]

for (const { name, path, content } of pages) {
  test(`the ${name} page fits the screen`, async ({ page }, testInfo) => {
    await signIn(page)
    await page.goto(path)
    await expect(page.getByText(content).first()).toBeVisible()
    await expectLargeTargets(page)
    await expectToFit(page, testInfo, name)
    await expectNothingCovered(page)
  })
}

const sheets = [
  { name: 'account-form', path: '/money/accounts', button: 'Tambah akun' },
  { name: 'divide-form', path: '/money/plan', button: 'Bagi uang' },
  { name: 'pocket-form', path: '/money/plan/food', button: 'Ubah pos' },
  { name: 'pay-form', path: '/money/plan', button: 'Sudah dibayar' },
  { name: 'limits-form', path: '/money/plan', button: /Batas setuju berdua/ },
  { name: 'cover-form', path: '/money/plan/treats', button: 'Tutup kelebihan' },
  { name: 'assign-form', path: '/money/plan', button: /Listrik/ },
  { name: 'transfer-form', path: '/money', button: /Pindah uang/ },
  { name: 'origin-form', path: '/money/automation', button: /Bank Lain/ },
  { name: 'shopping-form', path: '/meals/shopping', button: 'Belanja selesai' },
  { name: 'meal-form', path: '/meals', button: /Soto ayam Siang/ },
  { name: 'reminder-form', path: '/calendar/reminders', button: /Vitamin/ },
  { name: 'errand-form', path: '/errands', button: 'Tambah tugas' },
  { name: 'fact-form', path: '/facts', button: 'Servis motor' },
  { name: 'date-form', path: '/calendar/dates', button: 'Tambah tanggal' },
  { name: 'date-edit-form', path: '/calendar/dates', button: /Hari jadi contoh/ },
  { name: 'weight-form', path: '/health', button: 'Catat berat' },
  { name: 'pressure-form', path: '/health', button: 'Catat tensi' },
  { name: 'finish-form', path: '/travel/trip', button: 'Sudah jalan' },
  { name: 'targets-form', path: '/settings', button: 'Ubah target' },
  { name: 'place-form', path: '/map', button: 'Simpan tempat' },
  { name: 'note-form', path: '/notes', button: /Titip salam/ },
  { name: 'recipe-form', path: '/meals/recipes/r1', button: 'Ubah' },
]

for (const { name, path, button } of sheets) {
  test(`the ${name} sheet fits the screen`, async ({ page }, testInfo) => {
    await signIn(page)
    await page.goto(path)
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expectLargeTargets(page)
    await expectToFit(page, testInfo, name)
    await expect(page.getByRole('button', { name: 'Simpan', exact: true })).toBeEnabled()
  })
}

test('the back button closes the form first, then the page', async ({
  page,
}, testInfo) => {
  await signIn(page)
  await page.getByRole('link', { name: 'Uang', exact: true }).click()
  await page.getByRole('button', { name: 'Catat transaksi' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByLabel('Jumlah').fill('25000')
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'transaction-form')
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Uang' })).toBeVisible()
  await page.goBack()
  await expect(page.getByText('Sisa uang', { exact: true })).toBeVisible()
})

test('one search finds a record from any page', async ({ page }) => {
  await signIn(page)
  await page.getByRole('link', { name: 'Kalender' }).click()
  await page.getByRole('link', { name: 'Cari' }).click()
  await page.getByLabel('Cari apa aja').fill('tempe')
  await page.getByRole('button', { name: /Tempe goreng/ }).click()
  await expect(page.getByRole('heading', { name: 'Tempe goreng' })).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Cari apa aja')).toHaveValue('tempe')
})

test('the main button stays above the tabs', async ({ page }) => {
  await signIn(page)
  for (const [path, name] of [
    ['/money', 'Catat transaksi'],
    ['/calendar', 'Tambah pengingat'],
    ['/', 'Foto'],
    ['/chat', 'Foto'],
  ] as const) {
    await page.goto(path)
    const action = page.getByRole('button', { name, exact: true })
    const button = await action.or(page.getByLabel(name, { exact: true })).boundingBox()
    const tabs = await page.getByRole('link', { name: 'Kalender' }).boundingBox()
    expect(button && tabs && button.y + button.height).toBeLessThan(tabs?.y ?? 0)
  }
})

test('an entry from the first page comes back to it', async ({ page }, testInfo) => {
  await signIn(page)
  await page.getByRole('link', { name: 'Tensi' }).click()
  await page.getByLabel('Atas (sistol)', { exact: true }).fill('118')
  await page.getByLabel('Bawah (diastol)', { exact: true }).fill('76')
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Catat lagi' })).toBeVisible()
  await expect(page.getByText('Sisa uang', { exact: true })).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'saved-notice')
})

test('full stops and commas stay narrow in amounts', async ({ page }) => {
  await signIn(page)
  const [stop = 0, comma = 0, digit = 0] = await page
    .getByText('Rp7.303.000')
    .evaluate(async (amount) => {
      await document.fonts.ready
      return ['.', ',', '0'].map((character) => {
        const sample = document.createElement('span')
        sample.style.position = 'absolute'
        sample.textContent = character
        amount.append(sample)
        const { width } = sample.getBoundingClientRect()
        sample.remove()
        return width
      })
    })
  expect(stop).toBeLessThan(digit * 0.7)
  expect(comma).toBeLessThan(digit * 0.7)
})
