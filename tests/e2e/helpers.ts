import { expect, type Page, type Route, type TestInfo } from '@playwright/test'
import { tables, user } from './sample-data'
import { documentFiles } from './sample-documents'

const SERVER = 'http://127.0.0.1:54321'
const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
  'access-control-expose-headers': 'content-range',
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

function createSession() {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600
  const token = [
    encode({ alg: 'HS256' }),
    encode({ sub: user.id, exp: expiresAt }),
    'sample',
  ]
  return {
    access_token: token.join('.'),
    refresh_token: 'sample',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    user,
  }
}

function answerTable(route: Route) {
  const request = route.request()
  const name = new URL(request.url()).pathname.split('/').at(-1) ?? ''
  const rows = tables[name] ?? []
  if (!Array.isArray(rows)) return route.fulfill({ headers: HEADERS, json: rows })
  const wantsOne = request.headers().accept?.includes('pgrst.object')
  return route.fulfill({
    status: 200,
    headers: { ...HEADERS, 'content-range': `0-0/${rows.length}` },
    json: wantsOne ? rows[0] : rows,
  })
}

function answerFile(route: Route) {
  const request = route.request()
  if (request.method() !== 'GET') return route.fulfill({ headers: HEADERS, json: {} })
  const path = new URL(request.url()).pathname.split('/documents/')[1] ?? ''
  const file = documentFiles[path]
  if (!file) return route.fulfill({ status: 404, headers: HEADERS, json: {} })
  return route.fulfill({ ...file, headers: HEADERS })
}

export async function useSampleServer(page: Page) {
  await page.routeWebSocket(/\/realtime\//, () => undefined)
  await page.route(`${SERVER}/**`, (route) => {
    const request = route.request()
    if (request.method() === 'OPTIONS') return route.fulfill({ headers: HEADERS })
    if (request.url().includes('/auth/v1/token')) {
      return route.fulfill({ headers: HEADERS, json: createSession() })
    }
    if (request.url().includes('/rest/v1/')) return answerTable(route)
    if (request.url().includes('/storage/v1/')) return answerFile(route)
    return route.fulfill({ status: 404, headers: HEADERS, json: {} })
  })
}

export function answerWith(page: Page, name: string, value: unknown) {
  return page.route(`${SERVER}/rest/v1/rpc/${name}`, (route) =>
    route.fulfill({ headers: HEADERS, json: value }),
  )
}

export async function signIn(page: Page) {
  await page.goto('/')
  await page.getByText('Denny', { exact: true }).click()
  await page.getByLabel('Kata sandi').fill('contoh')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByText('Rp7.303.000')).toBeVisible()
}

export async function expectToFit(page: Page, testInfo: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  const sideways = await page
    .locator('nav')
    .evaluateAll((navs) => navs.filter((nav) => nav.scrollWidth > nav.clientWidth).length)
  expect(sideways).toBe(0)
  await page.screenshot({
    path: testInfo.outputPath(`${name}.png`),
    animations: 'disabled',
  })
  await page.screenshot({
    path: testInfo.outputPath(`${name}-full.png`),
    animations: 'disabled',
    fullPage: true,
  })
}

export async function expectLargeTargets(page: Page) {
  const small = await page
    .locator(
      'button:visible, nav a:visible, input:visible:not([type=radio], [type=checkbox])',
    )
    .evaluateAll((elements) =>
      elements
        .filter((element) => !element.hasAttribute('aria-hidden'))
        .filter((element) => element.getBoundingClientRect().height < 43.5)
        .map((element) => element.textContent),
    )
  expect(small).toEqual([])
}

export async function expectNothingCovered(page: Page) {
  const covered = await page
    .locator('main')
    .locator('a:visible, button:visible, input:visible, p:visible')
    .evaluateAll((elements) => {
      const floatOf = (element: Element | null): Element | null => {
        if (!element || element === document.body) return null
        const { position } = getComputedStyle(element)
        if (position === 'sticky' || position === 'fixed') return element
        return floatOf(element.parentElement)
      }
      return elements
        .filter((element) => {
          if (floatOf(element) || element.closest('[aria-hidden]')) return false
          element.scrollIntoView({ block: 'center', behavior: 'instant' })
          const box = element.getBoundingClientRect()
          const hit = document.elementFromPoint(
            box.left + box.width / 2,
            box.bottom - Math.min(4, box.height / 2),
          )
          return floatOf(hit) !== null
        })
        .map((element) => element.textContent || element.getAttribute('aria-label'))
    })
  expect(covered).toEqual([])
}

export function toReply(answer: unknown) {
  return {
    stopReason: 'end_turn',
    content: [{ type: 'text', text: JSON.stringify(answer) }],
  }
}
