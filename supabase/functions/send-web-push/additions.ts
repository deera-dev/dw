import type { PushPerson } from './facts.ts'
import type { Message } from './message.ts'

export type Lines = { morning: string[]; evening: string[] }

export type Addition = {
  messages: (person: PushPerson) => Message[]
  lines: (person: PushPerson) => Lines
}

export const NO_LINES: Lines = { morning: [], evening: [] }

function attempt<Result>(run: () => Result, otherwise: Result): Result {
  try {
    return run()
  } catch {
    return otherwise
  }
}

export function orNothing(plan: () => Addition): Addition {
  return {
    messages: (person) => attempt(() => plan().messages(person), []),
    lines: (person) => attempt(() => plan().lines(person), NO_LINES),
  }
}

export function joinLines(additions: Addition[], person: PushPerson): Lines {
  const all = additions.map(({ lines }) => lines(person))
  return {
    morning: all.flatMap(({ morning }) => morning),
    evening: all.flatMap(({ evening }) => evening),
  }
}
