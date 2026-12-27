import type { BodyNote } from './entry'

const COUNTS = 'nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh'.split(
  ' ',
)
const COUNT = `\\d{1,2}|${COUNTS.slice(1).join('|')}`

const WATER = new RegExp(
  `^(?:aku |saya )?(?:abis |habis )?minum(?: air)?(?: putih)?(?: (se|(?:${COUNT}) ?)gelas)?$`,
)
const SMOKING = new RegExp(
  `^(?:aku |saya )?(?:abis |habis )?(?:rokok|ngerokok|merokok)(?: (se|(?:${COUNT}) ?)batang)?$`,
)
const WEIGHT =
  /^(?:berat badan|berat|bb|timbangan|timbang)(?: hari ini| sekarang| tadi pagi)? (\d{2,3}(?:[.,]\d)?)(?: ?(?:kg|kilo))?$/
const PRESSURE =
  /^(?:tensi|tekanan darah)(?: darah)?(?: hari ini| sekarang)? (\d{2,3}) ?(?:\/|per) ?(\d{2,3})(?:,? nadi (\d{2,3}))?$/

const MOST_GLASSES = 8
const MOST_CIGARETTES = 20

function readCount(spoken: string | undefined): number {
  const word = spoken?.trim()
  if (!word || word === 'se') return 1
  return /^\d/.test(word) ? Number(word) : COUNTS.indexOf(word)
}

function isWithin(value: number, lowest: number, highest: number): boolean {
  return value >= lowest && value <= highest
}

export function isPossible(body: BodyNote): boolean {
  switch (body.kind) {
    case 'water':
      return Number.isInteger(body.glasses) && isWithin(body.glasses, 1, MOST_GLASSES)
    case 'smoking':
      return (
        Number.isInteger(body.cigarettes) && isWithin(body.cigarettes, 1, MOST_CIGARETTES)
      )
    case 'weight':
      return isWithin(body.kilograms, 20, 300)
    case 'pressure':
      return (
        isWithin(body.systolic, 50, 300) &&
        isWithin(body.diastolic, 30, 200) &&
        body.systolic > body.diastolic &&
        (body.pulse === null || isWithin(body.pulse, 30, 250))
      )
  }
}

function findBody(text: string): BodyNote | null {
  const water = WATER.exec(text)
  if (water) return { kind: 'water', glasses: readCount(water[1]) }
  const smoking = SMOKING.exec(text)
  if (smoking) return { kind: 'smoking', cigarettes: readCount(smoking[1]) }
  const weight = WEIGHT.exec(text)
  if (weight) return { kind: 'weight', kilograms: Number(weight[1]?.replace(',', '.')) }
  const pressure = PRESSURE.exec(text)
  if (!pressure) return null
  return {
    kind: 'pressure',
    systolic: Number(pressure[1]),
    diastolic: Number(pressure[2]),
    pulse: pressure[3] ? Number(pressure[3]) : null,
  }
}

export function readBody(text: string): BodyNote | null {
  const body = findBody(text)
  return body && isPossible(body) ? body : null
}
