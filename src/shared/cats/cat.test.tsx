import { readdirSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Cat } from './cat'
import { CAT_MOODS, type CatName } from './moods'

const cats = Object.keys(CAT_MOODS) as CatName[]

test('every mood of every cat has a drawing for its head and its whole body', () => {
  const drawings = cats.flatMap((cat) =>
    CAT_MOODS[cat].flatMap((mood) => [`${cat}-${mood}-head.svg`, `${cat}-${mood}.svg`]),
  )
  expect(readdirSync('public/cats').sort()).toEqual(drawings.sort())
})

test('Jejen never shows the anger that belongs to Joji', () => {
  render(<Cat who="jejen" mood="hissing" pose="head" alt="Jejen" className="" />)
  expect(screen.getByRole('img')).toHaveAttribute('src', '/cats/jejen-calm-head.svg')
})
