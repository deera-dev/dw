import { expect, test } from '@playwright/test'
import { expectLargeTargets, expectToFit, signIn, useSampleServer } from './helpers'
import { moneyPlan } from './sample-money-plan'

test('a month that is not divided yet comes with a draft', async ({ page }, testInfo) => {
  await useSampleServer(page)
  await page.route('**/rest/v1/rpc/money_plan', (route) =>
    route.fulfill({
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
      },
      json: { ...moneyPlan, isAllocated: false, unassigned: 8_000_000 },
    }),
  )
  await signIn(page)
  await page.goto('/money/plan')
  await expect(page.getByRole('button', { name: 'Pakai pembagian ini' })).toBeVisible()
  await expectLargeTargets(page)
  await expectToFit(page, testInfo, 'plan-draft')
})
