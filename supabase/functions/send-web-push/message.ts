export const SWITCHES = [
  'money',
  'review',
  'pockets',
  'bills',
  'purchases',
  'shopping',
  'menu',
  'exercise',
  'water',
  'dates',
  'shared',
] as const

export type Switch = (typeof SWITCHES)[number]

export type Message = {
  key: string
  switch: Switch | 'exactReminders' | 'summary'
  who: 'joji' | 'jejen'
  title: string
  body: string
  url: string
  from: Date
}

export type Notice = Pick<Message, 'key' | 'who' | 'title' | 'body' | 'url'>
export type Parcel = { notice: Notice; keys: string[] }

const MOST_LINES = 5

function joinOf(messages: Message[]): Message | null {
  const [first] = messages
  if (!first || messages.length === 1) return first ?? null
  const lines = [
    ...new Set(messages.map(({ title, body }) => (body ? `${title}: ${body}` : title))),
  ]
  if (lines.length === 1) return first
  const hidden = lines.length - MOST_LINES
  return {
    ...first,
    title: first.who === 'joji' ? 'Kabar uang' : 'Kabar rumah',
    body: [
      ...lines.slice(0, MOST_LINES),
      ...(hidden > 0 ? [`dan ${hidden} lagi`] : []),
    ].join('\n'),
    url: messages.every(({ url }) => url === first.url)
      ? first.url
      : first.who === 'joji'
        ? '/money'
        : '/',
  }
}

const standsAlone = (message: Message) =>
  message.switch === 'exactReminders' || message.switch === 'summary'

export function joinMessages(messages: Message[]): Parcel[] {
  const others = messages.filter((message) => !standsAlone(message))
  const groups = [
    ...messages.filter(standsAlone).map((message) => [message]),
    ...(['joji', 'jejen'] as const).map((who) =>
      others.filter((message) => message.who === who),
    ),
  ]
  return groups.flatMap((group) => {
    const notice = joinOf(group)
    return notice ? [{ notice, keys: group.map(({ key }) => key) }] : []
  })
}
