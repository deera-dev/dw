import type { Answer, Shop } from './choose.ts'

export type Claim = { shops: Shop[]; categories: string[] }

export type Helpers = {
  readSecret: () => Promise<string | undefined>
  claim: () => Promise<Claim>
  choose: (shops: Shop[], categories: string[]) => Promise<Answer[]>
  save: (answers: Answer[]) => Promise<number>
}

export async function sortShops(request: Request, helpers: Helpers): Promise<Response> {
  const given = request.headers.get('x-cron-secret')
  if (!given || given !== (await helpers.readSecret())) {
    return Response.json({ step: 'secret' }, { status: 401 })
  }
  const { shops, categories } = await helpers.claim()
  if (shops.length === 0) return Response.json({ sorted: 0 })
  const answers = await helpers.choose(shops, categories)
  return Response.json({ sorted: await helpers.save(answers) })
}
