import PostalMime from 'postal-mime'
import { sampleMail } from '../sample-mail'
import { type ItemsRead, readItems } from './read-items'
import { type Settings, settingOf } from './settings'

export const SETTINGS: Settings = {
  'tagihan@net.example': {
    reads: 'bill',
    label: 'Internet Contoh',
    names: ['netcontoh'],
  },
  'cicilan@kredit.example': {
    reads: 'bill',
    label: 'Cicilan Contoh',
    names: ['kredit contoh'],
    repeats: true,
  },
  'struk@pasar.example': { reads: 'receipt' },
  'info@pasar.example': { reads: 'order', label: 'Pasar Contoh' },
  'toko@aplikasi.example': { reads: 'renewal' },
  'pajak@samsat.example': { reads: 'notice', label: 'Pajak kendaraan' },
  'makan@antar.example': { reads: 'food' },
  'tiket.example': { reads: 'booking', label: 'Tiket Contoh' },
  'klinik.example': { reads: 'booking', label: 'Klinik Contoh', kind: 'appointment' },
}

export const SENT = new Date('2026-12-28T03:00:00Z')

export async function readFrom(
  from: string,
  subject: string,
  body: string[] | string,
): Promise<ItemsRead> {
  const html =
    typeof body === 'string' ? body : body.map((line) => `<p>${line}</p>`).join('')
  const mail = await PostalMime.parse(sampleMail({ from, subject, html }))
  const setting = settingOf(from, SETTINGS)
  if (!setting) throw new Error('sender_missing')
  return readItems(mail, setting, SETTINGS, SENT)
}
