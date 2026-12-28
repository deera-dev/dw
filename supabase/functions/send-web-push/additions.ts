import type { PushPerson } from './facts.ts'
import type { Message } from './message.ts'

export type Lines = { morning: string[]; evening: string[] }

export type Addition = {
  messages: (person: PushPerson) => Message[]
  lines: (person: PushPerson) => Lines
}

export const NO_LINES: Lines = { morning: [], evening: [] }

export function joinLines(additions: Addition[], person: PushPerson): Lines {
  const all = additions.map(({ lines }) => lines(person))
  return {
    morning: all.flatMap(({ morning }) => morning),
    evening: all.flatMap(({ evening }) => evening),
  }
}
