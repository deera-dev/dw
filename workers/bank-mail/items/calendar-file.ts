import type { Email } from 'postal-mime'
import { momentOf } from './item-text'

export type CalendarEntry = {
  id: string
  title: string | null
  place: string | null
  day: string | null
  startsAt: string | null
  isCancelled: boolean
}

const ZONES: Record<string, string> = {
  'Asia/Jakarta': '+07:00',
  'Asia/Pontianak': '+07:00',
  'Asia/Makassar': '+08:00',
  'Asia/Jayapura': '+09:00',
}

const asText = (content: string | ArrayBuffer | Uint8Array) =>
  typeof content === 'string' ? content : new TextDecoder().decode(content)

const plain = (value: string | undefined) =>
  value
    ?.replace(/\\n/gi, ' ')
    .replace(/\\([,;\\])/g, '$1')
    .trim() || null

type Property = { settings: string; value: string }

function propertiesOf(text: string): Map<string, Property> {
  const found = new Map<string, Property>()
  for (const line of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const [, name, settings = '', value] =
      line.match(/^([\w-]+)((?:;[^:]*)?):(.*)$/) ?? []
    if (name && value !== undefined && !found.has(name.toUpperCase())) {
      found.set(name.toUpperCase(), { settings, value })
    }
  }
  return found
}

function startOf(property: Property | undefined) {
  const [, year, month, day, hours, minutes, utc] =
    property?.value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)?$/) ?? []
  const date = [year, month, day].join('-')
  const zoneName = property?.settings.match(/TZID="?([^";]+)/i)?.[1] ?? 'Asia/Jakarta'
  const zone = utc ? 'Z' : ZONES[zoneName]
  return momentOf(hours && zone ? `${date}T${hours}:${minutes}${zone}` : date)
}

export function readCalendarFiles({ attachments }: Email): CalendarEntry[] {
  return attachments
    .filter(
      ({ mimeType, filename }) =>
        mimeType === 'text/calendar' || filename?.toLowerCase().endsWith('.ics'),
    )
    .flatMap(({ content }) => {
      const text = asText(content)
      const [head = '', ...events] = text.split(/^BEGIN:VEVENT\s*$/m)
      const isCancelledFile = /^METHOD:CANCEL\s*$/m.test(head)
      return events.flatMap((event) => {
        const properties = propertiesOf(event.split(/^BEGIN:VALARM\s*$/m)[0] ?? '')
        const id = properties.get('UID')?.value.trim()
        if (!id) return []
        return [
          {
            id,
            title: plain(properties.get('SUMMARY')?.value),
            place: plain(properties.get('LOCATION')?.value),
            ...startOf(properties.get('DTSTART')),
            isCancelled:
              isCancelledFile || properties.get('STATUS')?.value.trim() === 'CANCELLED',
          },
        ]
      })
    })
}
