import { expect, test } from 'vitest'
import { isLink, mapsAddress, readMapsLink } from './maps-link'

test.each([
  [
    'https://www.google.com/maps/place/Kopi+Pojok/@-6.1,106.7,17z/data=!3d-6.2!4d106.8',
    { latitude: -6.2, longitude: 106.8, name: 'Kopi Pojok' },
  ],
  [
    'https://www.google.co.id/maps/@-6.1,106.7,15z',
    { latitude: -6.1, longitude: 106.7, name: '' },
  ],
  [
    mapsAddress({ latitude: -6.2, longitude: 106.8 }),
    { latitude: -6.2, longitude: 106.8, name: '' },
  ],
])('reads the spot from %s', (link, place) => {
  expect(readMapsLink(link)).toEqual(place)
})

test.each([
  'https://maps.app.goo.gl/abc',
  'https://example.com/maps/@-6.1,106.7,15z',
  'https://www.google.com/maps/@-96.1,106.7,15z',
  'Kopi Pojok',
])('finds no spot in %s', (text) => {
  expect(readMapsLink(text)).toBeNull()
})

test('tells a link from a name', () => {
  expect(isLink(' https://maps.app.goo.gl/abc')).toBe(true)
  expect(isLink('Kopi Pojok')).toBe(false)
})
