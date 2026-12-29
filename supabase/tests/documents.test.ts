import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import { DENNY, STRANGER, WULAN } from './database'
import { db, openTestDatabase } from './money-plan-steps'

openTestDatabase()

const LOOSE_RULE = `create policy loose on storage.objects
  for all to anon, authenticated using (true) with check (true)`

const pathIn = (id: string, extension = 'jpg') => `${id}/${randomUUID()}.${extension}`

const putFile = (path: string, bucket = 'documents') =>
  db.run('insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, path])

const putDocument = (id: string, title: string, paths: string[]) =>
  db.run('insert into documents (id, title, paths) values ($1, $2, $3)', [
    id,
    title,
    paths,
  ])

const count = (table: string) => db.value<number>(`select count(*)::int from ${table}`)

async function asOwner(sql: string) {
  await db.run('reset role')
  await db.run(sql)
  await db.as(DENNY)
}

async function withoutLogin() {
  await db.run('reset role')
  await db.run("set local request.user_id = ''")
  await db.run('set local role anon')
}

test('both of us see a document and its file', async () => {
  const id = randomUUID()
  const path = pathIn(id)
  await putFile(path)
  await putDocument(id, 'KTP', [path])
  await db.as(WULAN)
  expect(await count('documents')).toBe(1)
  expect(await count('storage.objects')).toBe(1)
})

test('the files are private and only pictures or PDF', async () => {
  await db.run('reset role')
  expect(
    await db.value("select to_jsonb(b) from storage.buckets b where id = 'documents'"),
  ).toMatchObject({
    public: false,
    file_size_limit: 10 * 1024 * 1024,
    allowed_mime_types: ['image/jpeg', 'application/pdf'],
  })
})

test.each([
  ['another account', () => db.as(STRANGER)],
  ['someone without a login', withoutLogin],
])('%s sees no file and adds none, even under a loose rule', async (_who, enter) => {
  await asOwner(LOOSE_RULE)
  await putFile(pathIn(randomUUID()))
  await enter()
  expect(await count('storage.objects')).toBe(0)
  await expect(putFile(pathIn(randomUUID()))).rejects.toThrow('row-level')
})

test('another account sees no document', async () => {
  const id = randomUUID()
  await putDocument(id, 'KTP', [pathIn(id)])
  await db.as(STRANGER)
  expect(await count('documents')).toBe(0)
})

test('other files stay the way they were', async () => {
  await asOwner(LOOSE_RULE)
  await asOwner(`insert into storage.buckets (id, name) values ('other', 'other')`)
  await withoutLogin()
  await putFile('anything.png', 'other')
  expect(await count('storage.objects')).toBe(1)
})

test.each(['ktp.jpg', `${randomUUID()}/page.html`])(
  'refuses the name %s',
  async (name) => {
    await expect(putFile(name)).rejects.toThrow('row-level')
  },
)

test('a stored file is never overwritten', async () => {
  const path = pathIn(randomUUID())
  await putFile(path)
  await db.run("update storage.objects set name = 'changed'")
  expect(await db.value('select name from storage.objects')).toBe(path)
})

test.each(['KTP 3171 2345 6789 0001', 'Paspor X1234567'])(
  'refuses a number in the name: %s',
  async (title) => {
    const id = randomUUID()
    await expect(putDocument(id, title, [pathIn(id)])).rejects.toThrow('no_numbers')
  },
)

test.each([
  ["another document's file", () => [pathIn(randomUUID())]],
  ['an address', () => ['https://example.com/a.jpg']],
])('refuses %s', async (_what, paths) => {
  await expect(putDocument(randomUUID(), 'KTP', paths())).rejects.toThrow('own_files')
})

test('refuses a document without a file', async () => {
  await expect(putDocument(randomUUID(), 'KTP', [])).rejects.toThrow('check')
})

test('only day-old files without a document count as strays', async () => {
  const id = randomUUID()
  const [kept, stray, fresh] = [pathIn(id), pathIn(id, 'pdf'), pathIn(id)]
  await putDocument(id, 'KK', [kept])
  await putFile(fresh)
  await asOwner(`insert into storage.objects (bucket_id, name, created_at) values
    ('documents', '${kept}', now() - interval '2 days'),
    ('documents', '${stray}', now() - interval '2 days')`)
  expect(await db.value('select stray_document_files()')).toEqual([stray])
})
