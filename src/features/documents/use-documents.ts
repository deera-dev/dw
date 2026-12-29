import { useQuery } from '@tanstack/react-query'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  clearStrayFiles,
  deleteDocument,
  downloadFile,
  fetchDocuments,
  insertDocument,
  removeFiles,
  updateDocument,
  uploadFile,
} from './api'
import type { HouseholdDocument } from './document'

const KEYS = [queryKeys.documents]

export type Page = { key: string; path: string } | { key: string; file: Blob }

type Draft = {
  id: string
  title: string
  ownerId: string | null
  pages: Page[]
  edited: HouseholdDocument | undefined
}

async function saveDocument({ id, title, ownerId, pages, edited }: Draft) {
  const paths: string[] = []
  for (const page of pages) {
    paths.push('path' in page ? page.path : await uploadFile(id, page.file))
  }
  const row = { title, owner_id: ownerId, paths }
  if (!edited) await insertDocument({ id, ...row })
  else if (!(await updateDocument(edited, row)))
    return messages.documents.changedElsewhere
  const dropped = edited?.paths.filter((path) => !paths.includes(path)) ?? []
  await removeFiles(dropped).catch(() => undefined)
  await clearStrayFiles().catch(() => undefined)
  return null
}

export function useDocuments() {
  return useQuery({ queryKey: queryKeys.documents, queryFn: fetchDocuments })
}

export function useDocumentFile(path: string) {
  return useQuery({
    queryKey: queryKeys.documentFile(path),
    queryFn: () => downloadFile(path),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  })
}

export function useSaveDocument() {
  return useSave(saveDocument, KEYS)
}

export function useRemoveDocument() {
  return useSave(deleteDocument, KEYS)
}
