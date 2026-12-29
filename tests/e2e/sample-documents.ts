const card = (title: string, color: string) => `<svg xmlns="http://www.w3.org/2000/svg"
  width="1600" height="1000" font-family="sans-serif">
  <rect width="1600" height="1000" rx="60" fill="${color}"/>
  <text x="100" y="180" font-size="90" font-weight="700">${title}</text>
  <text x="100" y="420" font-size="60">Nama: Orang Contoh</text>
  <text x="100" y="540" font-size="60">Nomor: 0000 0000 0000 0000</text>
  <rect x="1180" y="320" width="320" height="420" rx="30" fill="#8a93a8"/>
</svg>`

const page = 'BT /F1 28 Tf 60 740 Td (Kartu Keluarga contoh) Tj ET'

const pdf = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length ${page.length}>>stream
${page}
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>`

export const documentFiles: Record<string, { contentType: string; body: string }> = {
  'card/front.jpg': { contentType: 'image/svg+xml', body: card('CONTOH', '#b9d3f0') },
  'card/back.jpg': { contentType: 'image/svg+xml', body: card('BELAKANG', '#d9e2ef') },
  'family/all.pdf': { contentType: 'application/pdf', body: pdf },
}

const document = (id: string, title: string, owner: string | null, paths: string[]) => ({
  id,
  title,
  owner_id: owner,
  paths,
  created_by: 'first',
  created_at: '2026-12-01T03:00:00Z',
})

const access = {
  hasPin: true,
  changedBy: 'second',
  changedAt: '2026-12-29T03:00:00Z',
  openSeconds: 300,
  lockedSeconds: 0,
}

export const shutDocuments = { ...access, openSeconds: 0 }

export const documentTables = {
  document_access: access,
  documents: [
    document('card', 'KTP', 'first', ['card/front.jpg', 'card/back.jpg']),
    document('licence', 'SIM', 'first', ['card/front.jpg']),
    document('second-card', 'KTP', 'second', ['card/front.jpg']),
    document('family', 'KK', null, ['family/all.pdf']),
    document('wedding', 'Buku nikah', null, ['card/front.jpg', 'card/back.jpg']),
  ],
}
