import type { Plugin } from 'vite'

const GOOGLE = [
  'https://*.googleapis.com',
  'https://*.gstatic.com',
  'https://*.google.com',
].join(' ')

function originsOf(databaseUrl: string | undefined): string {
  if (!databaseUrl) return ''
  const { origin } = new URL(databaseUrl)
  return `${origin} ${origin.replace(/^http/, 'ws')}`
}

export function securityHeaders(databaseUrl: string | undefined) {
  const contentSecurityPolicy = {
    'default-src': "'self'",
    'script-src': `'self' ${GOOGLE} blob:`,
    'style-src': "'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src': "'self' data: https://fonts.gstatic.com",
    'img-src': `'self' data: blob: ${GOOGLE} https://*.googleusercontent.com https://*.ggpht.com`,
    'connect-src': `'self' ${originsOf(databaseUrl)} ${GOOGLE} data: blob:`,
    'worker-src': "'self' blob:",
    'frame-src': 'https://*.google.com',
    'object-src': "'none'",
    'base-uri': "'none'",
    'form-action': "'self'",
    'frame-ancestors': "'none'",
  }
  return {
    'Content-Security-Policy': Object.entries(contentSecurityPolicy)
      .map(([directive, sources]) => `${directive} ${sources}`)
      .join('; '),
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-Robots-Tag': 'noindex',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'geolocation=(self), camera=(), microphone=(), payment=()',
  }
}

export function securityHeadersPlugin(databaseUrl: string | undefined): Plugin {
  const headers = securityHeaders(databaseUrl)
  return {
    name: 'security-headers',
    config: () => ({ preview: { headers } }),
    generateBundle() {
      const lines = Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: `/*\n${lines.join('\n')}\n`,
      })
    },
  }
}
