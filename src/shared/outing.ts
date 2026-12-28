export type Outing = {
  place: string | null
  travelMinutes: number | null
  bring: string[]
}

export const TRAVEL_CHOICES = [15, 30, 45, 60, 90, 120]
export const MOST_THINGS = 12

const RULES: [RegExp, string[]][] = [
  [/\b(?:usg|kandungan|bidan|obgyn)\b/, ['KTP', 'Buku KIA', 'Hasil periksa terakhir']],
  [
    /\b(?:dokter|rumah sakit|rs|klinik|periksa|kontrol)\b/,
    ['KTP', 'Kartu BPJS atau asuransi', 'Hasil periksa terakhir'],
  ],
  [/\bvaksin\b.*\b(?:joji|jejen|kucing)\b/, ['Buku vaksin', 'Tas kucing']],
  [/\b(?:bandara|pesawat|terbang)\b/, ['KTP', 'Tiket', 'Charger']],
  [/\b(?:kereta|stasiun|kapal|travel)\b/, ['KTP', 'Tiket', 'Charger']],
  [/\b(?:samsat|stnk|perpanjang sim|pajak motor|pajak mobil)\b/, ['KTP', 'STNK', 'BPKB']],
  [/\b(?:nikahan|kondangan|resepsi)\b/, ['Undangan', 'Amplop']],
  [/\b(?:renang|kolam|pantai)\b/, ['Baju ganti', 'Handuk', 'Tabir surya']],
  [/\b(?:gym|futsal|badminton|lari|senam|yoga)\b/, ['Air minum', 'Handuk', 'Baju ganti']],
]

type Earlier = {
  title: string
  place: string | null
  travel_minutes: number | null
  bring: string[]
  created_at: string
}

const isSame = (a: string | null, b: string | null) =>
  a !== null && b !== null && a.trim().toLowerCase() === b.trim().toLowerCase()

export function usualThings(title: string, place: string | null): string[] {
  const words = `${title} ${place ?? ''}`.toLowerCase()
  return RULES.find(([pattern]) => pattern.test(words))?.[1] ?? []
}

export function knownPlaces(earlier: Earlier[]): string[] {
  const newest = earlier.toSorted((a, b) => b.created_at.localeCompare(a.created_at))
  const places = new Map<string, string>()
  for (const { place } of newest) {
    if (place && !places.has(place.toLowerCase())) places.set(place.toLowerCase(), place)
  }
  return [...places.values()]
}

export function travelTo(place: string | null, earlier: Earlier[]): number | null {
  const newest = earlier.toSorted((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    newest.find((each) => each.travel_minutes !== null && isSame(each.place, place))
      ?.travel_minutes ?? null
  )
}

export function completeOuting(
  title: string,
  { place, travelMinutes, bring }: Outing,
  earlier: Earlier[],
): Outing {
  const before = earlier
    .filter((each) => isSame(each.title, title) && each.bring.length > 0)
    .toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0]
  return {
    place,
    travelMinutes: travelMinutes ?? travelTo(place, earlier),
    bring: bring.length > 0 ? bring : (before?.bring ?? usualThings(title, place)),
  }
}

export function readThings(written: string): string[] {
  const things = written
    .split(/[,;\n]| dan /)
    .map((thing) => thing.trim())
    .filter(Boolean)
  return [...new Set(things)].slice(0, MOST_THINGS)
}
