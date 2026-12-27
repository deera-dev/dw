const BANKS = new Set(
  `bca blu bni bri bsi btn cimb dana danamon flazz gopay jago jenius linkaja mandiri maybank
  ocbc ovo permata seabank shopeepay superbank`.split(/\s+/),
)

const wordsOf = (name: string) => name.toLowerCase().split(/\s+/)

export function findAccountName(spoken: string, accountNames: string[]): string | null {
  const said = spoken.replace(/^(?:rekening|rek|akun) (?=.)/, '')
  const exact = accountNames.find((name) => name.toLowerCase() === said)
  if (exact) return exact
  const words = wordsOf(said)
  const alike = accountNames.filter((name) =>
    words.every((word) => wordsOf(name).includes(word)),
  )
  const [only] = alike
  if (only && alike.length === 1) return only
  return alike.length > 1 || BANKS.has(said) ? said : null
}
