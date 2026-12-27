import { expect, test } from 'vitest'
import { findAccountName } from './find-account'

const names = ['BCA Utama', 'Dompet', 'blu', 'blu Bersama', 'Mandiri', 'Mandiri Kerja']

test('an account is found by its name or by the only word that fits', () => {
  expect(findAccountName('dompet', names)).toBe('Dompet')
  expect(findAccountName('bca', names)).toBe('BCA Utama')
  expect(findAccountName('rekening bca', names)).toBe('BCA Utama')
  expect(findAccountName('blu', names)).toBe('blu')
})

test('a bank that fits more than one or none is asked, not guessed', () => {
  expect(findAccountName('bca', ['BCA Utama', 'BCA Kerja'])).toBe('bca')
  expect(findAccountName('bri', names)).toBe('bri')
})

test('a word that is no account stays unknown', () => {
  expect(findAccountName('kartu baru', names)).toBeNull()
  expect(findAccountName('budi', names)).toBeNull()
})
