const SHORTEST_GUESS = 4

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
}

export function matchesText(text: string, query: string): boolean {
  const words = wordsOf(text).join(' ')
  return wordsOf(query).every((word) => words.includes(word))
}

function isOneSlipAway(word: string, typed: string): boolean {
  if (Math.abs(word.length - typed.length) > 1) return false
  let start = 0
  while (start < word.length && word[start] === typed[start]) start++
  const rests = [
    [word.slice(start + 1), typed.slice(start + 1)],
    [word.slice(start + 1), typed.slice(start)],
    [word.slice(start), typed.slice(start + 1)],
    [
      word.slice(start + 2),
      word[start] === typed[start + 1] && word[start + 1] === typed[start]
        ? typed.slice(start + 2)
        : null,
    ],
  ]
  return rests.some(([left, right]) => left === right)
}

export function resemblesText(text: string, query: string): boolean {
  const words = wordsOf(text)
  return wordsOf(query).every((typed) =>
    words.some(
      (word) =>
        word.includes(typed) ||
        (typed.length >= SHORTEST_GUESS &&
          /^\p{L}+$/u.test(typed) &&
          isOneSlipAway(word, typed)),
    ),
  )
}
