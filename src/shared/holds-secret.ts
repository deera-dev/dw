const LONG_NUMBER = /\d(?:[ .-]?\d){14,}/
const ACCOUNT_NUMBER =
  /\b(?:kartu|rekening|rek|virtual account|va)\b[^\n]{0,24}?\b\d(?:[ .-]?\d){9,}/i
const DOCUMENT_NUMBER =
  /\b(?:ktp|nik|kk|npwp|paspor|sim|bpjs)\b[^\n]{0,24}?\b[a-z]{0,2} ?\d(?:[.-]?\d){5,}/i
const PASSWORD =
  /\b(?:password|passwords|kata sandi|sandi|passcode|pin|otp|cvv|cvc|kode (?:verifikasi|otp|akses|pintu|gembok))\b(?:nya)?(?: \p{L}+){0,3}?(?: ?[:=] ?| (?:itu|adalah) | )(?=\S*\d)\S{3,}/iu
const PASSWORD_GIVEN = /\b(?:password|kata sandi|sandi|passcode)(?:nya)? ?[:=] ?\S+/i
const AMOUNT = /\brp ?\d[\d.]*(?:,\d+)?|\b\d{1,3}(?:\.\d{3})+\b/gi

const SECRETS = [LONG_NUMBER, ACCOUNT_NUMBER, DOCUMENT_NUMBER, PASSWORD, PASSWORD_GIVEN]

export function holdsSecret(text: string): boolean {
  const words = text.replace(AMOUNT, ' ')
  return SECRETS.some((pattern) => pattern.test(words))
}
