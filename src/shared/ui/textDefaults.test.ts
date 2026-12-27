import { withTextDefaults } from './textDefaults'

test('gives plain text a font, a colour and a size', () => {
  expect(withTextDefaults()).toBe('font-sans text-ink text-base')
})

test('leaves out a default that the class already sets', () => {
  expect(withTextDefaults('font-bold text-muted text-sm')).toBe(
    'font-bold text-muted text-sm',
  )
  expect(withTextDefaults('text-[15px]')).toBe('font-sans text-ink text-[15px]')
})

test('is not misled by alignment or by a word inside another class', () => {
  expect(withTextDefaults('text-center')).toBe('font-sans text-ink text-base text-center')
})
