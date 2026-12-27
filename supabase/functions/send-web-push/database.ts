export class StepError extends Error {
  readonly step: string
  readonly status: number
  readonly code: string

  constructor(step: string, status: number, code = '') {
    super(`${step} answered ${status}`)
    this.step = step
    this.status = status
    this.code = code
  }
}

type Ask = {
  step: string
  path: string
  method?: string
  body?: unknown
  prefer?: string
}

export type Database = { ask: <Answer>(request: Ask) => Promise<Answer> }

function headersFor(key: string): Record<string, string> {
  return key.startsWith('eyJ')
    ? { apikey: key, authorization: `Bearer ${key}` }
    : { apikey: key }
}

export function openDatabase(
  url: string,
  sender: string[] | { key: string; authorization: string },
): Database {
  let choices = Array.isArray(sender)
    ? sender.map(headersFor)
    : [{ apikey: sender.key, authorization: sender.authorization }]

  async function ask<Answer>(request: Ask): Promise<Answer> {
    const { step, path, method = 'GET', body, prefer } = request
    const [headers, ...others] = choices
    if (!headers) throw new StepError('keys', 0)
    const response = await fetch(`${url}/rest/v1/${path}`, {
      method,
      headers: {
        ...headers,
        'content-type': 'application/json',
        ...(prefer && { prefer }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    })
    const text = await response.text()
    if (response.status === 401 && others.length > 0) {
      choices = others
      return ask(request)
    }
    if (!response.ok) {
      const [, code = ''] = /"code"\s*:\s*"(\w+)"/.exec(text) ?? []
      throw new StepError(step, response.status, code)
    }
    return (text ? JSON.parse(text) : null) as Answer
  }

  return { ask }
}
