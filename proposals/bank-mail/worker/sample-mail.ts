type MailParts = {
  from?: string
  to?: string
  subject?: string
  results?: string
  id?: string
  headers?: string[]
  html?: string
  text?: string
}

export const GENUINE =
  'mx.cloudflare.net; dkim=pass header.d=bca.co.id; dmarc=pass header.from=bca.co.id policy.dmarc=reject; spf=pass smtp.mailfrom=someone@example.com'

export function sampleMail({
  from = 'BCA <contoh@bca.co.id>',
  to = 'orang@example.com',
  subject = 'Contoh Transaksi',
  results = GENUINE,
  id = '<contoh-1@bca.co.id>',
  headers = [],
  html,
  text = '',
}: MailParts = {}): string {
  return [
    ...(results ? [`Authentication-Results: ${results}`] : []),
    ...headers,
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `Message-ID: ${id}`,
    'Date: Sun, 27 Dec 2026 05:15:00 +0000',
    `Content-Type: ${html ? 'text/html' : 'text/plain'}; charset=utf-8`,
    '',
    html ?? text,
  ].join('\r\n')
}

export function table(rows: Record<string, string>): string {
  const cells = Object.entries(rows).map(
    ([label, value]) => `<tr><td>${label}</td><td>:</td><td><b>${value}</b></td></tr>`,
  )
  return `<html><head><style>td{color:red}</style></head><body><table>${cells.join('')}</table></body></html>`
}
