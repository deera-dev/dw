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

export function readBody(text: string): BodyNote | null {
  const water = WATER.exec(text)
  if (water) {
    const glasses = readCount(water[1])
    return isWithin(glasses, 1, MOST_GLASSES) ? { kind: 'water', glasses } : null
  }
  const smoking = SMOKING.exec(text)
  if (smoking) {
    const cigarettes = readCount(smoking[1])
    return isWithin(cigarettes, 1, MOST_CIGARETTES)
      ? { kind: 'smoking', cigarettes }
      : null
  }
  const weight = WEIGHT.exec(text)
  if (weight) {
    const kilograms = Number(weight[1]?.replace(',', '.'))
    return isWithin(kilograms, 20, 300) ? { kind: 'weight', kilograms } : null
  }
  const pressure = PRESSURE.exec(text)
  if (!pressure) return null
  const [systolic, diastolic] = [Number(pressure[1]), Number(pressure[2])]
  const pulse = pressure[3] ? Number(pressure[3]) : null
  const isPossible =
    isWithin(systolic, 50, 300) &&
    isWithin(diastolic, 30, 200) &&
    systolic > diastolic &&
    (pulse === null || isWithin(pulse, 30, 250))
  return isPossible ? { kind: 'pressure', systolic, diastolic, pulse } : null
}
