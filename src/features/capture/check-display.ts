import type { DisplayAnswer } from './display-answer'
import type { BodyNote } from './entry'
import type { Reading, ReadingDoubt } from './note-line'
import { isPossible } from './read-body'

export type Measure = Extract<BodyNote, { kind: 'pressure' | 'weight' }>

export type LastMeasures = {
  mine: { weight: number | null; systolic: number | null; diastolic: number | null }
  partner: { weight: number } | null
}

type Seen = { picture: string; takenAt: Date; now: Date; last: LastMeasures }

const FAR_WEIGHT = 5
const FAR_SYSTOLIC = 40
const FAR_DIASTOLIC = 25
const OLD_MS = 3 * 60 * 60 * 1000

function toMeasure(display: DisplayAnswer): Measure {
  if (display.kind === 'weight') {
    return { kind: 'weight', kilograms: display.kilograms ?? 0 }
  }
  const { systolic, diastolic, pulse } = display
  return {
    kind: 'pressure',
    systolic: systolic ?? 0,
    diastolic: diastolic ?? 0,
    pulse,
  }
}

const isFar = (value: number, last: number | null, most: number) =>
  last !== null && Math.abs(value - last) > most

function isUnlikeLast(measure: Measure, { mine }: LastMeasures): boolean {
  if (measure.kind === 'weight') {
    return isFar(measure.kilograms, mine.weight, FAR_WEIGHT)
  }
  return (
    isFar(measure.systolic, mine.systolic, FAR_SYSTOLIC) ||
    isFar(measure.diastolic, mine.diastolic, FAR_DIASTOLIC)
  )
}

function isLikePartner(measure: Measure, { mine, partner }: LastMeasures): boolean {
  if (measure.kind !== 'weight' || !partner || !mine.weight) return false
  const { kilograms } = measure
  return Math.abs(kilograms - partner.weight) < Math.abs(kilograms - mine.weight)
}

export function checkDisplay(display: DisplayAnswer, seen: Seen) {
  const { picture, takenAt, now, last } = seen
  const measure = toMeasure(display)
  const isPulseLost =
    display.kind === 'pressure' && display.isPulseShown && display.pulse === null
  const isSharp = display.isClear && isPossible(measure) && !isPulseLost
  const isPartners = isUnlikeLast(measure, last) && isLikePartner(measure, last)
  const doubts: ReadingDoubt[] = []
  if (!isSharp || (isUnlikeLast(measure, last) && !isPartners)) doubts.push('figures')
  if (isPartners) doubts.push('owner')
  if (now.getTime() - takenAt.getTime() > OLD_MS) doubts.push('taken')
  const reading: Reading = {
    picture,
    takenAt: takenAt.toISOString(),
    ownerId: null,
    isNoted: false,
    doubts,
  }
  return { entry: measure, reading }
}

export function toLogId(picture: string): string {
  const digits = picture.padEnd(32, '0').slice(0, 32)
  return [
    digits.slice(0, 8),
    digits.slice(8, 12),
    `4${digits.slice(13, 16)}`,
    `8${digits.slice(17, 20)}`,
    digits.slice(20),
  ].join('-')
}
