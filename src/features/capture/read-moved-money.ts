import { AMOUNT_PATTERN, readAmount } from './amount'
import type { MoneyNote } from './entry'
import { findAccountName } from './find-account'
import { isPlainLabel } from './plain-label'

type Moved = Omit<MoneyNote, 'kind' | 'date'>

type Phrase = { head: string; amount: number; tails: Map<string, string> }

const AMOUNTS = new RegExp(`(?<![\\w.,])${AMOUNT_PATTERN}(?!\\w)`, 'g')
const BEFORE_TAIL = /\s+(?=(?:ke|di|dari|lewat|via|pakai|pake)\s)/
const SALARY =
  /^(?:(?:terima|dapat|dapet) )?(gaji|bonus|thr)( denny| wulan)?(?: bulan ini)?(?: (?:(?:udah|sudah) )?(?:masuk|cair))?$/
const RECEIVED =
  /^(?:(?:ada )?(?:(?:uang|duit|transfer|transferan|tf) )?masuk|(?:masuk|terima|dapat|dapet)(?: (?:uang|duit|transfer|transferan|tf))?)$/
const SENT = /^(?:transfer|tf|trf)(?: (?:uang|duit))?$/
const MOVED = /^(?:pindah|pindahin|pindahkan|transfer|tf|trf)(?: (?:uang|duit))?$/
const INTO = ['ke', 'di', 'lewat', 'via']
const OUT_OF = ['dari', 'pakai', 'pake', 'lewat', 'via']

function readPhrase(text: string): Phrase | null {
  const [written, ...more] = text.match(AMOUNTS) ?? []
  const amount = readAmount(written ?? '')
  if (!written || !amount || more.length > 0) return null
  const [head = '', ...ends] = text
    .replace(written, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(BEFORE_TAIL)
  const tails = new Map<string, string>()
  for (const end of ends) {
    const [word = '', ...rest] = end.split(' ')
    if (tails.has(word)) return null
    tails.set(word, rest.join(' '))
  }
  return { head, amount, tails }
}

function readAccount({ tails }: Phrase, words: string[], accountNames: string[]) {
  const said = words.flatMap((word) => tails.get(word) ?? [])
  const [spoken, ...more] = said
  if (!spoken) return { name: null, isClear: true }
  const name = findAccountName(spoken, accountNames)
  return { name, isClear: name !== null && more.length === 0 }
}

function readIncome(phrase: Phrase, accountNames: string[]): Moved | null {
  const { head, amount, tails } = phrase
  const [, pay, owner = ''] = SALARY.exec(head) ?? []
  if (!pay && !RECEIVED.test(head)) return null
  if (tails.has('pakai') || tails.has('pake')) return null
  const { name: accountName, isClear } = readAccount(phrase, INTO, accountNames)
  const from = tails.get('dari')
  if (!isClear) return null
  if (from && (!isPlainLabel(from) || findAccountName(from, accountNames))) return null
  const what = pay ? `${pay}${owner}` : 'uang'
  const label = from ? `${what} dari ${from}` : pay ? what : 'uang masuk'
  return { direction: 'in', amount, label, accountName }
}

function readTransfer(phrase: Phrase, accountNames: string[]): Moved | null {
  const { head, amount, tails } = phrase
  const to = tails.get('ke')
  if (!to || tails.has('di') || !(SENT.test(head) || MOVED.test(head))) return null
  const { name: accountName, isClear } = readAccount(phrase, OUT_OF, accountNames)
  if (!isClear) return null
  const toAccountName = findAccountName(to, accountNames)
  if (toAccountName) {
    if (toAccountName === accountName) return null
    const label = 'pindah uang'
    return { direction: 'transfer', amount, label, accountName, toAccountName }
  }
  if (!SENT.test(head) || !isPlainLabel(to)) return null
  return { direction: 'out', amount, label: `transfer ke ${to}`, accountName }
}

export function readMovedMoney(text: string, accountNames: string[]): Moved | null {
  const phrase = readPhrase(text)
  if (!phrase) return null
  return readIncome(phrase, accountNames) ?? readTransfer(phrase, accountNames)
}
