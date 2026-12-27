import { expect, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'
import { now } from './sample-time'

const JAKARTA_OFFSET = 7

const parts = [
  { hour: 7, name: 'morning', content: 'Yang perlu diurus' },
  { hour: 12, name: 'midday', content: 'Makan siang' },
  { hour: 17, name: 'afternoon', content: 'Makan malam' },
  { hour: 21, name: 'evening', content: 'Keluar hari ini' },
]

for (const { hour, name, content } of parts) {
  test(`the first page fits the screen in the ${name}`, async ({ page }, testInfo) => {
    const moment = new Date(now)
    moment.setUTCHours(hour - JAKARTA_OFFSET, 5, 0, 0)
    await page.clock.setFixedTime(moment)
    await useSampleServer(page)
    await signIn(page)
    await expect(page.getByText(content).first()).toBeVisible()
    await expect(page.getByText('Yang perlu diurus')).toBeVisible()
    await expectLargeTargets(page)
    await expectToFit(page, testInfo, `home-${name}`)
  })
}
