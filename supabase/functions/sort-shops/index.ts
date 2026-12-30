import { openDatabase, StepError } from '../send-web-push/database.ts'
import { chooseCategories } from './choose.ts'
import { type Claim, type Helpers, sortShops } from './handle.ts'

declare const Deno: {
  env: { get: (name: string) => string | undefined }
  serve: (handler: (request: Request) => Promise<Response>) => void
}

const USUAL_MODEL = 'claude-sonnet-5-6'

function readKeys(...names: string[]): string[] {
  return names.flatMap((name) => {
    const value = Deno.env.get(name)
    if (!value) return []
    return value.startsWith('{') ? Object.values<string>(JSON.parse(value)) : [value]
  })
}

function openHelpers(): Helpers {
  const database = openDatabase(
    Deno.env.get('SUPABASE_URL') ?? '',
    readKeys('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS'),
  )
  return {
    readSecret: async () => {
      const [settings] = await database.ask<{ cron_secret: string }[]>({
        step: 'settings',
        path: 'push_settings?select=cron_secret',
      })
      return settings?.cron_secret
    },
    claim: () =>
      database.ask<Claim>({
        step: 'claim',
        path: 'rpc/claim_shops',
        method: 'POST',
        body: {},
      }),
    choose: (shops, categories) =>
      chooseCategories(
        {
          apiKey: Deno.env.get('ANTHROPIC_API_KEY') ?? '',
          model: Deno.env.get('AI_MODEL') || USUAL_MODEL,
        },
        shops,
        categories,
      ),
    save: (answers) =>
      database.ask<number>({
        step: 'save',
        path: 'rpc/save_shop_categories',
        method: 'POST',
        body: { p_answers: answers },
      }),
  }
}

Deno.serve((request) =>
  sortShops(request, openHelpers()).catch((error: unknown) => {
    const problem =
      error instanceof StepError
        ? { step: error.step, status: error.status, code: error.code }
        : { step: 'claude', name: error instanceof Error ? error.name : '' }
    return Response.json(problem, { status: 500 })
  }),
)
