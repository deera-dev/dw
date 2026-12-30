import type { Email } from 'postal-mime'
import { type ItemKind, itemOf, type MailItem } from './item'
import { momentOf } from './item-text'

type Data = Record<string, unknown>

const SCRIPT =
  /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi

const isData = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const dataIn = (data: Data, name: string): Data => {
  const value = data[name]
  return isData(value) ? value : {}
}

const textIn = (data: Data, ...names: string[]): string | null =>
  names.map((name) => data[name]).find((value) => typeof value === 'string' && value) as
    | string
    | null

const nameOf = (data: Data, field: string): string | null =>
  textIn(data, field) ?? textIn(dataIn(data, field), 'iataCode', 'name')

function flatten(value: unknown): Data[] {
  if (Array.isArray(value)) return value.flatMap(flatten)
  if (!isData(value)) return []
  return [value, ...flatten(value['@graph'])]
}

function dataOf({ html }: Email): Data[] {
  return [...(html ?? '').matchAll(SCRIPT)].flatMap(([, text = '']) => {
    try {
      return flatten(JSON.parse(text))
    } catch {
      return []
    }
  })
}

type Found = {
  kind: ItemKind
  title: string | null
  time: string | null
  place: string | null
}

function journey(name: string, trip: Data, stop: 'Airport' | 'Station' | 'BusStop') {
  const from = nameOf(trip, `departure${stop}`)
  const to = nameOf(trip, `arrival${stop}`)
  return {
    kind: 'trip' as const,
    title: from && to ? `${name} ${from} ke ${to}` : name,
    time: textIn(trip, 'departureTime'),
    place: from,
  }
}

function read(data: Data): Found | null {
  const about = dataIn(data, 'reservationFor')
  const name = textIn(about, 'name')
  const location = textIn(about, 'location') ?? textIn(dataIn(about, 'location'), 'name')
  switch (data['@type']) {
    case 'FlightReservation':
      return journey('Pesawat', about, 'Airport')
    case 'TrainReservation':
      return journey('Kereta', about, 'Station')
    case 'BusReservation':
      return journey('Bus', about, 'BusStop')
    case 'LodgingReservation':
      return {
        kind: 'trip',
        title: name && `Menginap di ${name}`,
        time: textIn(data, 'checkinTime', 'checkinDate'),
        place: name,
      }
    case 'EventReservation':
      return {
        kind: 'event',
        title: name,
        time: textIn(about, 'startDate'),
        place: location,
      }
    default:
      return null
  }
}

export function readReservationData(mail: Email, label: string): MailItem[] {
  const seen = new Set<string>()
  return dataOf(mail).flatMap((data) => {
    const found = read(data)
    const number = textIn(data, 'reservationNumber', 'reservationId')
    if (!found || !number) return []
    const { time, title, ...rest } = found
    const key = [number, title, time].join('|')
    if (seen.has(key)) return []
    const part = [...seen].filter((other) => other.startsWith(`${number}|`)).length
    seen.add(key)
    const isCancelled = /cancel/i.test(textIn(data, 'reservationStatus') ?? '')
    const moment = momentOf(time ?? '')
    return [
      itemOf({
        ...rest,
        ...moment,
        label,
        number,
        part,
        title: title ?? `Tiket ${label}`,
        state: isCancelled ? 'cancelled' : 'open',
        choices: moment.day || isCancelled ? null : [],
      }),
    ]
  })
}
