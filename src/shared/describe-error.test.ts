import { expect, test } from 'vitest'
import { describeError, describeLoginError } from './describe-error'

test.each([
  [new TypeError('Network request failed'), 'Internet putus. Coba lagi.'],
  [{ code: 'PGRST301', message: 'JWT expired' }, 'Sudah lama tidak dipakai. Masuk lagi.'],
  [
    { code: '23514', message: 'new row violates check constraint' },
    'Coba lagi sebentar lagi.',
  ],
  ['something odd', 'Coba lagi sebentar lagi.'],
])('explains %p without technical words', (error, text) => {
  expect(describeError(error)).toBe(text)
})

test.each([
  [
    { code: 'invalid_credentials', message: 'Invalid login credentials' },
    'Kata sandi salah.',
  ],
  [{ name: 'AuthRetryableFetchError', message: '{}' }, 'Internet putus. Coba lagi.'],
  [{ code: 'unexpected_failure' }, 'Belum bisa masuk. Coba lagi sebentar lagi.'],
])('explains the failed sign-in %p', (error, text) => {
  expect(describeLoginError(error)).toBe(text)
})
