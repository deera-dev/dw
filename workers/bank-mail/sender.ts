import type { Email } from 'postal-mime'

const RECEIVER = 'mx.cloudflare.net'

export type Sender = string | { paidWith: string }
export type Banks = Record<string, Sender>

const GOOGLE_CONFIRMATION = 'forwarding-noreply@google.com'

function valuesOf({ headers }: Email, name: string): string[] {
  return headers.filter(({ key }) => key === name).map(({ value }) => value)
}

function withoutQuotedText(value: string): string {
  let text = value.replace(/\\./g, '').replace(/"[^"]*"/g, '')
  while (/\([^()]*\)/.test(text)) text = text.replace(/\([^()]*\)/g, '')
  return text
}

function isGenuine(mail: Email): boolean {
  const [newest] = valuesOf(mail, 'authentication-results')
  if (!newest || valuesOf(mail, 'from').length !== 1) return false
  const [receiver, ...results] = withoutQuotedText(newest)
    .split(';')
    .map((part) => part.trim().toLowerCase())
  const verdicts = results.filter((result) => /^dmarc\s*=/.test(result))
  return (
    receiver === RECEIVER &&
    verdicts.length === 1 &&
    /^dmarc\s*=\s*pass(\s|$)/.test(verdicts[0] ?? '')
  )
}

export function senderOf(mail: Email): string | null {
  return isGenuine(mail) ? (mail.from?.address?.trim().toLowerCase() ?? null) : null
}

export function bankOf(mail: Email, banks: Banks): Sender | null {
  const sender = senderOf(mail) ?? ''
  const known = [sender, sender.split('@').at(-1) ?? ''].find((name) =>
    Object.hasOwn(banks, name),
  )
  return known ? (banks[known] ?? null) : null
}

export function isForwardingConfirmation(mail: Email): boolean {
  return senderOf(mail) === GOOGLE_CONFIRMATION
}
