import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'

const text = messages.documents
const NUMBERS = /\d(?:[ .-]?\d){8,}|[a-z][ -]?\d{6,}/i

export type HouseholdDocument = Tables<'documents'>
export type FileKind = 'jpg' | 'pdf'

export const kindOf = (path: string): FileKind => (path.endsWith('.pdf') ? 'pdf' : 'jpg')

export function describeFiles(paths: string[]): string {
  const pdfs = paths.filter((path) => kindOf(path) === 'pdf').length
  const pictures = paths.length - pdfs
  return [pictures > 0 && text.pictures(pictures), pdfs > 0 && text.pdfs(pdfs)]
    .filter(Boolean)
    .join(', ')
}

export function fullTitle(document: HouseholdDocument, people: Person[]): string {
  const owner = people.find(({ id }) => id === document.owner_id)?.name
  const { title } = document
  if (!owner || title.toLowerCase().includes(owner.toLowerCase())) return title
  return `${title} ${owner}`
}

export function isShared(title: string): boolean {
  return (text.common.shared as readonly string[]).includes(title)
}

export function findProblem(title: string, files: number): string | null {
  if (!title.trim()) return text.nameMissing
  if (NUMBERS.test(title)) return text.noNumbers
  if (files === 0) return text.filesMissing
  return null
}

export function nameFiles(title: string, files: Blob[]): File[] {
  return files.map((file, index) => {
    const extension = file.type === 'application/pdf' ? 'pdf' : 'jpg'
    const count = files.length > 1 ? ` ${index + 1}` : ''
    return new File([file], `${title}${count}.${extension}`, { type: file.type })
  })
}
