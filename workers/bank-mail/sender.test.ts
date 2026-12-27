import PostalMime from 'postal-mime'
import { expect, test } from 'vitest'
import { GENUINE, sampleMail } from './sample-mail'
import { bankOf, isForwardingConfirmation } from './sender'

const bank = async (parts: Parameters<typeof sampleMail>[0]) =>
  bankOf(await PostalMime.parse(sampleMail(parts)), {
    'bank.example': 'Bank Contoh',
    'lain.example': 'Bank Lain',
  })

test('knows the bank when the receiver checked the sender', async () => {
  expect(await bank({})).toBe('Bank Contoh')
  expect(await bank({ from: 'Bank Lain <contoh@lain.example>' })).toBe('Bank Lain')
})

test('one address of a bank can be known without the rest of its domain', async () => {
  const known = async (from: string) =>
    bankOf(await PostalMime.parse(sampleMail({ from })), {
      'contoh@bank.example': 'Bank Contoh',
    })
  expect(await known('Bank Contoh <Contoh@bank.example>')).toBe('Bank Contoh')
  expect(await known('Bank Contoh <promo@bank.example>')).toBeNull()
})

test.each([
  ['no check at all', { results: '' }],
  ['a failed check', { results: 'mx.cloudflare.net; dkim=pass; dmarc=fail' }],
  ['no policy', { results: 'mx.cloudflare.net; dkim=pass; dmarc=none' }],
  ['the check of someone else', { results: 'mail.example.com; dmarc=pass' }],
  [
    'a pass hidden in quotes',
    { results: 'mx.cloudflare.net; spf=pass smtp.mailfrom="a; dmarc=pass"@example.com' },
  ],
  [
    'a pass hidden in a comment',
    { results: 'mx.cloudflare.net; dmarc=fail (x; dmarc=pass (y))' },
  ],
  [
    'a pass further down',
    {
      results: 'mx.cloudflare.net; dmarc=fail',
      headers: [`Authentication-Results: ${GENUINE}`],
    },
  ],
  ['two senders', { headers: ['From: contoh@example.com'] }],
  ['a look-alike domain', { from: 'Bank Contoh <contoh@bank.example.example.com>' }],
  ['the name of a bank only', { from: '"contoh@bank.example" <contoh@example.com>' }],
])('refuses mail with %s', async (_, parts) => {
  expect(await bank(parts)).toBeNull()
})

test('knows the confirmation of a new forwarding address', async () => {
  const from = 'forwarding-noreply@google.com'
  const read = async (results: string) =>
    isForwardingConfirmation(await PostalMime.parse(sampleMail({ from, results })))
  expect(await read(GENUINE)).toBe(true)
  expect(await read('mx.cloudflare.net; dmarc=fail')).toBe(false)
})
