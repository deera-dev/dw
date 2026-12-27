import { expect, test } from 'vitest'
import vercel from '../vercel.json' with { type: 'json' }
import { productionDatabaseUrl } from './database-url.ts'
import { securityHeaders } from './security-headers.ts'

const policy = (url?: string) => securityHeaders(url)['Content-Security-Policy']

test('lets the app reach its own database, with live updates, and Google Maps', () => {
  const connect = /connect-src ([^;]+)/.exec(policy('https://sample.supabase.co'))?.[1]
  expect(connect).toContain('https://sample.supabase.co')
  expect(connect).toContain('wss://sample.supabase.co')
  expect(connect).toContain('https://*.googleapis.com')
})

test('refuses scripts written into the page and other sites that frame it', () => {
  const scripts = /script-src ([^;]+)/.exec(policy())?.[1]
  expect(scripts).not.toContain('unsafe')
  expect(policy()).toContain("frame-ancestors 'none'")
})

test('allows the location only for the app itself', () => {
  expect(securityHeaders(undefined)['Permissions-Policy']).toContain('geolocation=(self)')
})

test('ships the same headers with the app', () => {
  const shipped = vercel.headers[0]?.headers.map(({ key, value }) => [key, value])
  expect(Object.fromEntries(shipped ?? [])).toEqual(
    securityHeaders(productionDatabaseUrl),
  )
})
