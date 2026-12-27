import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Cat } from './cat'
import { MOODS } from './cat-look'

test('a cat on its own says who it is and how it feels', () => {
  render(<Cat who="joji" mood="happy" className="w-12" />)
  expect(screen.getByRole('img', { name: 'Joji, lagi senang' })).toBeVisible()
})

test('a cat next to its name stays quiet for screen readers', () => {
  render(<Cat who="jejen" mood="calm" isNamedNearby className="w-12" />)
  expect(screen.queryByRole('img')).toBeNull()
})

test.each(['head', 'sitting'] as const)('every mood has its own %s', (pose) => {
  const drawings = MOODS.map((mood) => {
    const { container } = render(
      <Cat who="joji" mood={mood} pose={pose} isNamedNearby className="w-12" />,
    )
    return container.innerHTML
  })
  expect(new Set(drawings).size).toBe(MOODS.length)
})
