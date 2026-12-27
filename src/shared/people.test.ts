import { expect, test } from 'vitest'
import type { Tables } from '@/lib/database.types'
import { arrangePeople } from './people'

const first = { id: 'a', name: 'denny' } as Tables<'profiles'>
const second = { id: 'b', name: 'wulan' } as Tables<'profiles'>

function summary(people: ReturnType<typeof arrangePeople>) {
  return people.map(({ key, name, isMe }) => [key, name, isMe])
}

test('puts Denny first and Wulan second on both phones', () => {
  expect(summary(arrangePeople([second, first], 'a', 'denny@deera.id'))).toEqual([
    ['denny', 'Denny', true],
    ['wulan', 'Wulan', false],
  ])
  expect(summary(arrangePeople([first, second], 'b', 'wulan@deera.id'))).toEqual([
    ['denny', 'Denny', false],
    ['wulan', 'Wulan', true],
  ])
})

test('keeps the colour of a person who changes their name', () => {
  const renamed = { ...second, name: 'sayang' }
  expect(summary(arrangePeople([first, renamed], 'a', 'denny@deera.id'))[1]).toEqual([
    'wulan',
    'Sayang',
    false,
  ])
})
