import { expect, type Page, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'

const MOMENTS = [0, 1, 2, 3, 4, 5]

test.beforeEach(async ({ page }) => {
  await useSampleServer(page)
  await signIn(page)
})

async function watchCats(page: Page, pathOf: (moment: number) => string) {
  const cats = page.getByRole('list').filter({ has: page.getByAltText('Joji') })
  const pictures: string[] = []
  for (const moment of MOMENTS) {
    const picture = await cats.screenshot({ path: pathOf(moment) })
    pictures.push(picture.toString('base64'))
    await page.waitForTimeout(600)
  }
  return new Set(pictures).size
}

test('Joji and Jejen greet an empty chat and keep moving', async ({ page }, testInfo) => {
  await page.goto('/chat')
  await expect(page.getByAltText('Jejen')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expectToFit(page, testInfo, 'chat-hello')
  const seen = await watchCats(page, (moment) =>
    testInfo.outputPath(`cats-${moment}.png`),
  )
  expect(seen).toBeGreaterThan(3)
})

test('the cats hold still for people who asked for less motion', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/chat')
  await expect(page.getByAltText('Jejen')).toBeVisible()
  await page.waitForLoadState('networkidle')
  const seen = await watchCats(page, (moment) =>
    testInfo.outputPath(`still-${moment}.png`),
  )
  expect(seen).toBe(1)
})

const HOMES = {
  joji: ['/money', '/money/plan', '/money/ask', '/money/review', '/history', '/settings'],
  jejen: [
    '/meals',
    '/meals/shopping',
    '/calendar',
    '/health',
    '/health/exercise',
    '/travel',
    '/map',
    '/notes',
    '/menu',
  ],
}

test('a cat sits on every page without covering anything', async ({ page }, testInfo) => {
  test.slow()
  for (const [name, paths] of Object.entries(HOMES)) {
    for (const path of paths) {
      await page.goto(path)
      const cat = page.getByRole('link', {
        name: new RegExp(`Ngobrol sama ${name}`, 'i'),
      })
      const picture = cat.locator('img')
      await expect(picture).toBeVisible()
      await expect
        .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBeGreaterThan(0)
      const covered = await cat.evaluate((link) => {
        const own = link.querySelector('img')?.getBoundingClientRect()
        if (!own) return ['no picture']
        const most = 5
        return [...document.querySelectorAll('main a, main button, main input')]
          .filter((other) => other !== link)
          .filter((other) => {
            const box = other.getBoundingClientRect()
            return (
              box.top < own.bottom - most &&
              box.bottom > own.top &&
              box.left < own.right &&
              box.right > own.left
            )
          })
          .map((other) => other.outerHTML.slice(0, 120))
      })
      expect(covered, path).toEqual([])
      await expectLargeTargets(page)
      await expectToFit(page, testInfo, `cat${path.replaceAll('/', '-')}`)
    }
  }
})

test('a press on Joji takes the subject of the page to the chat', async ({ page }) => {
  await page.goto('/money/plan')
  await page.getByRole('link', { name: /Ngobrol sama Joji/ }).click()
  await expect(page.getByRole('button', { name: /^Sisa .+ berapa\?$/ })).toBeVisible()
  await page.getByRole('link', { name: 'Kembali' }).click()
  await expect(page).toHaveURL(/\/money$/)
})
