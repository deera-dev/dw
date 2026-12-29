import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { handOver } from '@/shared/hand-over'
import {
  recordedFiles,
  recordedWrites,
  refuseFiles,
  setFiles,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { type Prepared, prepareFile } from './prepare-file'

vi.mock('@/shared/hand-over', () => ({ handOver: vi.fn() }))
vi.mock('./prepare-file', async (original) => ({
  ...(await original<typeof import('./prepare-file')>()),
  prepareFile: vi.fn(),
}))

const FRONT = 'a/front.jpg'
const BACK = 'a/back.jpg'
const picture = new Blob(['front'], { type: 'image/jpeg' })

const documents = [
  { id: 'a', title: 'KTP', owner_id: 'second', paths: [FRONT, BACK] },
  { id: 'b', title: 'KK', owner_id: null, paths: ['b/family.pdf'] },
]

const prepareAs = (result: Prepared) => vi.mocked(prepareFile).mockResolvedValue(result)
const choose = () => new File(['card'], 'card.png', { type: 'image/png' })

beforeEach(() => {
  setTables({ profiles, documents, stray_document_files: ['old/stray.jpg'] })
  setFiles({ [FRONT]: picture, [BACK]: picture })
  setSignedIn(true)
  prepareAs(picture)
  vi.mocked(handOver).mockClear()
  URL.createObjectURL = () => 'blob:sample'
  URL.revokeObjectURL = () => undefined
})

test('opens a document in one tap, and downloads nothing before that', async () => {
  const { user } = renderApp('/documents')
  const hers = await screen.findByRole('region', { name: 'Wulan' })
  expect(recordedFiles).toEqual([])
  await user.click(within(hers).getByRole('button', { name: 'KTP 2 foto' }))
  const sheet = await screen.findByRole('dialog', { name: 'KTP Wulan' })
  expect(
    await within(sheet).findByRole('img', { name: 'KTP Wulan, halaman 2' }),
  ).toBeVisible()
  await user.click(within(sheet).getByRole('button', { name: 'Kirim atau simpan' }))
  const [files = []] = vi.mocked(handOver).mock.calls[0] ?? []
  expect(files.map(({ name }) => name)).toEqual(['KTP Wulan 1.jpg', 'KTP Wulan 2.jpg'])
})

test('hides the document while DW is in the background', async () => {
  const { user } = renderApp('/documents')
  await user.click(await screen.findByRole('button', { name: 'KTP 2 foto' }))
  const page = await screen.findByRole('img', { name: 'KTP Wulan, halaman 1' })
  const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(page.closest('.invisible')).not.toBeNull()
  state.mockRestore()
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(page.closest('.invisible')).toBeNull()
})

test('stores a shared document from two taps and a picture', async () => {
  const { user } = renderApp('/documents')
  await user.click(await screen.findByRole('button', { name: 'Tambah dokumen' }))
  await user.upload(screen.getByLabelText('Pilih foto atau PDF'), choose())
  expect(await screen.findByText('Foto 1')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Buku nikah' }))
  expect(screen.getByRole('radio', { name: 'Berdua' })).toBeChecked()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  const [upload, cleared] = recordedFiles
  expect(upload).toMatchObject({ action: 'upload', type: 'image/jpeg' })
  expect(cleared).toEqual({ action: 'remove', path: 'old/stray.jpg' })
  expect(recordedWrites).toEqual([
    {
      table: 'documents',
      action: 'upsert',
      value: {
        id: upload?.path.split('/')[0],
        title: 'Buku nikah',
        owner_id: null,
        paths: [upload?.path],
      },
    },
  ])
})

test('keeps the form when the picture did not arrive', async () => {
  const { user } = renderApp('/documents')
  await user.click(await screen.findByRole('button', { name: 'Tambah dokumen' }))
  await user.upload(screen.getByLabelText('Pilih foto atau PDF'), choose())
  await user.click(await screen.findByRole('button', { name: 'SIM' }))
  refuseFiles()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Belum tersimpan. Internet putus. Coba lagi.',
  )
  expect(screen.getByLabelText('Nama dokumen')).toHaveValue('SIM')
  expect(recordedWrites).toEqual([])
})

test.each([
  ['tooLarge', 'PDF-nya lebih dari 10 MB. Pilih yang lebih kecil.'],
  ['unreadable', 'Ada berkas yang tidak bisa dibuka. Pilih foto atau PDF lain.'],
] as const)('says why a file is refused: %s', async (reason, words) => {
  prepareAs(reason)
  const { user } = renderApp('/documents')
  await user.click(await screen.findByRole('button', { name: 'Tambah dokumen' }))
  await user.upload(screen.getByLabelText('Pilih foto atau PDF'), choose())
  expect(await screen.findByText(words)).toBeVisible()
  expect(screen.queryByText('Foto 1')).toBeNull()
})

test('takes one page off and leaves the other', async () => {
  const { user } = renderApp('/documents')
  await user.click(await screen.findByRole('button', { name: 'KTP 2 foto' }))
  await user.click(await screen.findByRole('button', { name: 'Ubah' }))
  await user.click(await screen.findByRole('button', { name: 'Lepas Foto 2' }))
  recordedFiles.length = 0
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'documents',
      action: 'update',
      value: { title: 'KTP', owner_id: 'second', paths: [FRONT] },
    },
  ])
  expect(recordedFiles[0]).toEqual({ action: 'remove', path: BACK })
})

test('asks before it deletes a document with its pictures', async () => {
  const { user } = renderApp('/documents')
  await user.click(await screen.findByRole('button', { name: 'KTP 2 foto' }))
  await user.click(await screen.findByRole('button', { name: 'Ubah' }))
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Hapus KTP dan semua fotonya dari DW?',
  )
  recordedFiles.length = 0
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedFiles).toEqual([
    { action: 'remove', path: FRONT },
    { action: 'remove', path: BACK },
  ])
})

test('the search finds a document by its name and owner', async () => {
  const { user } = renderApp('/search?q=ktp wulan')
  await user.click(await screen.findByRole('button', { name: 'KTP Wulan' }))
  expect(await screen.findByRole('dialog', { name: 'KTP Wulan' })).toBeVisible()
})
