const AMOUNTS = new Set(
  `satu dua tiga empat lima setengah seperempat
   kg kilo gram gr g ons liter l ml
   papan butir bungkus bks pack pak botol kaleng ikat buah biji ekor lembar siung sachet
   kotak dus karung sendok sdm sdt secukupnya`.split(/\s+/),
)

export function wordsOf(title: string): string[] {
  return title
    .trim()
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter((word) => word && !AMOUNTS.has(word))
}

export function thingOf(title: string): string {
  return wordsOf(title).toSorted().join(' ') || title.trim().toLowerCase()
}
