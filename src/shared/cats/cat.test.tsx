import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Cat } from './cat'
import { JEJEN_MOODS, JOJI_MOODS } from './cat-look'

test('a cat on its own says who it is and how it feels', () => {
  render(<Cat who="joji" mood="happy" className="w-12" />)
  expect(screen.getByRole('img', { name: 'Joji, lagi senang' })).toBeVisible()
})

test('a cat next to its name stays quiet for screen readers', () => {
  render(<Cat who="jejen" mood="calm" isNamedNearby className="w-12" />)
  expect(screen.queryByRole('img')).toBeNull()
})

test.each(['head', 'whole'] as const)('every mood has its own %s drawing', (pose) => {
  const joji = JOJI_MOODS.map((mood) => (
    <Cat key={mood} who="joji" mood={mood} pose={pose} className="" />
  ))
  const jejen = JEJEN_MOODS.map((mood) => (
    <Cat key={mood} who="jejen" mood={mood} pose={pose} className="" />
  ))
  render([...joji, ...jejen])
  const drawings = screen.getAllByRole('img').map((cat) => cat.innerHTML)
  expect(new Set(drawings).size).toBe(JOJI_MOODS.length + JEJEN_MOODS.length)
})
