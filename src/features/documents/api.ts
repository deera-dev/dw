import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import type { HouseholdDocument } from './document'

const files = () => supabase.storage.from('documents')

export function fetchDocuments(): Promise<HouseholdDocument[]> {
  return unwrap(supabase.from('documents').select('*').order('title'))
}

export async function downloadFile(path: string): Promise<Blob> {
  const { data, error } = await files().download(path, {}, { cache: 'no-store' })
  if (error) throw error
  return data
}

export async function uploadFile(documentId: string, file: Blob): Promise<string> {
  const extension = file.type === 'application/pdf' ? 'pdf' : 'jpg'
  const path = `${documentId}/${crypto.randomUUID()}.${extension}`
  const { error } = await files().upload(path, file, {
    contentType: file.type,
    cacheControl: '0',
  })
  if (error) throw error
  return path
}

export function insertDocument(input: TablesInsert<'documents'>) {
  return unwrap(supabase.from('documents').upsert(input, { ignoreDuplicates: true }))
}

export async function updateDocument(
  { id, paths }: HouseholdDocument,
  patch: TablesUpdate<'documents'>,
): Promise<boolean> {
  const changed = await unwrap(
    supabase
      .from('documents')
      .update(patch)
      .eq('id', id)
      .filter('paths', 'eq', `{${paths.join(',')}}`)
      .select('id'),
  )
  return changed.length > 0
}

export async function removeFiles(paths: string[]) {
  if (paths.length === 0) return
  const { error } = await files().remove(paths)
  if (error) throw error
}

export async function clearStrayFiles() {
  await removeFiles(await unwrap(supabase.rpc('stray_document_files')))
}

export async function deleteDocument({ id, paths }: HouseholdDocument) {
  const gone = await unwrap(supabase.from('documents').delete().eq('id', id).select('id'))
  if (gone.length === 0) return messages.documents.pinNeeded
  await removeFiles(paths).catch(() => undefined)
}
