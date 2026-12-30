import { expect, test } from 'vitest'
import type { Person } from '@/shared/people'
import {
  describeFiles,
  findProblem,
  fullTitle,
  type HouseholdDocument,
  nameFiles,
} from './document'
import { fitDocument } from './prepare-file'

const people = [
  { id: 'first', name: 'Denny' },
  { id: 'second', name: 'Wulan' },
] as Person[]

const card = (title: string, owner: string | null) =>
  ({ title, owner_id: owner }) as HouseholdDocument

test.each([
  [['a.jpg'], 'Foto'],
  [['a.jpg', 'b.jpg'], '2 foto'],
  [['a.pdf'], 'PDF'],
  [['a.jpg', 'b.pdf', 'c.pdf'], 'Foto, 2 PDF'],
])('describes %j', (paths, words) => {
  expect(describeFiles(paths)).toBe(words)
})

test('says whose document it is, once', () => {
  expect(fullTitle(card('KTP', 'second'), people)).toBe('KTP Wulan')
  expect(fullTitle(card('Ijazah Wulan', 'second'), people)).toBe('Ijazah Wulan')
  expect(fullTitle(card('KK', null), people)).toBe('KK')
})

test.each([
  ['', 1, 'Isi nama dokumennya.'],
  ['KTP 3171234567890001', 1, 'Nomornya tidak usah ditulis. Cukup ada di fotonya.'],
  ['Paspor X1234567', 1, 'Nomornya tidak usah ditulis. Cukup ada di fotonya.'],
  ['KTP', 0, 'Pilih foto atau PDF-nya dulu.'],
  ['Ijazah S1 2014', 1, null],
])('checks "%s" with %i files', (title, files, problem) => {
  expect(findProblem(title, files)).toBe(problem)
})

test('names the files after the document', () => {
  const picture = new Blob(['a'], { type: 'image/jpeg' })
  const pdf = new Blob(['b'], { type: 'application/pdf' })
  expect(nameFiles('KTP Denny', [picture]).map(({ name }) => name)).toEqual([
    'KTP Denny.jpg',
  ])
  expect(nameFiles('KK', [picture, pdf]).map(({ name }) => name)).toEqual([
    'KK 1.jpg',
    'KK 2.pdf',
  ])
})

test('keeps a picture sharp and never enlarges it', () => {
  expect(fitDocument(6000, 4000)).toEqual({ width: 3000, height: 2000 })
  expect(fitDocument(1200, 800)).toEqual({ width: 1200, height: 800 })
})
