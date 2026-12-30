import type { Email } from 'postal-mime'
import { linesOf } from '../mail-text'
import { hasCode } from '../read-mail'
import type { MailItem } from './item'
import { localDay } from './item-text'
import { readBill, readBillReceipt, readNotice, readRenewal } from './read-bill'
import { readBooking } from './read-booking'
import { type FoodOrder, readFood } from './read-food'
import { readOrder } from './read-order'
import type { Setting, Settings } from './settings'

export type ItemsRead = { items: MailItem[]; food: FoodOrder | null }

const SECRET_SUBJECT =
  /\b(?:otp|password|kata sandi|kode verifikasi|verification code)\b/i
const SECRET = /\b(?:password|kata sandi|passcode)(?: (?:anda|kamu|baru))? ?:/i
const ANSWER_MARKS = /^(?:(?:fwd?|re|tr) ?: ?)+/i

function readBySetting(
  mail: Email,
  setting: Setting,
  settings: Settings,
  lines: string[],
  sentOn: string,
): MailItem[] {
  const subject = (mail.subject ?? '').replace(ANSWER_MARKS, '')
  switch (setting.reads) {
    case 'bill':
      return readBill(subject, lines, setting)
    case 'receipt':
      return readBillReceipt(subject, lines, settings)
    case 'renewal':
      return readRenewal(subject, lines)
    case 'notice':
      return readNotice(subject, sentOn, setting.label)
    case 'order':
      return readOrder(subject, lines, setting.label)
    case 'booking':
      return readBooking(mail, lines, sentOn, setting)
    case 'food':
      return []
  }
}

export function readItems(
  mail: Email,
  setting: Setting,
  settings: Settings,
  sentAt: Date,
): ItemsRead {
  const lines = linesOf(mail)
  const everything = [mail.subject, ...lines].join(' ')
  if (
    SECRET_SUBJECT.test(mail.subject ?? '') ||
    SECRET.test(everything) ||
    hasCode(everything)
  ) {
    return { items: [], food: null }
  }
  return {
    items: readBySetting(mail, setting, settings, lines, localDay(sentAt)),
    food: setting.reads === 'food' ? readFood(lines) : null,
  }
}
