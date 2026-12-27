import { expect, type Page, test } from '@playwright/test'
import { expectToFit, signIn, useSampleServer } from './helpers'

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
