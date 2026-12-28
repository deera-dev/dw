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
  'errands',
] as const

export type Switch = (typeof SWITCHES)[number]

export type Answer = {
  label: string
  kind: 'purchase' | 'water' | 'day' | 'errand'
  ref: string
  answer: 'yes' | 'no'
}

export type Message = {
  key: string
  switch: Switch | 'exactReminders' | 'summary'
  who: 'joji' | 'jejen'
  title: string
  body: string
  url: string
  isQuestion?: boolean
  isLasting?: boolean
  isUrgent?: boolean
  answers?: Answer[]
  from: Date
}

export type Notice = Pick<
  Message,
  'key' | 'who' | 'title' | 'body' | 'url' | 'answers' | 'isLasting'
>
export type Parcel = { notice: Notice; keys: string[] }

const MOST_LINES = 5
const MOST_QUESTIONS = 3

function joinOf(messages: Message[]): Message | null {
  const [first] = messages
  if (!first || messages.length === 1) return first ?? null
  const lines = [
    ...new Set(messages.map(({ title, body }) => (body ? `${title}: ${body}` : title))),
  ]
  if (lines.length === 1) return first
  const hidden = lines.length - MOST_LINES
  const { answers: _answers, ...rest } = first
  return {
    ...rest,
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

function joinQuestions(messages: Message[]): Message[][] {
  return messages.length > MOST_QUESTIONS
    ? [messages.map((message) => ({ ...message, url: '/money/review' }))]
    : messages.map((message) => [message])
}

export function joinMessages(messages: Message[]): Parcel[] {
  const standsAlone = ({ switch: name, isUrgent }: Message) =>
    isUrgent || name === 'exactReminders' || name === 'summary' || name === 'water'
  const others = messages.filter((message) => !standsAlone(message))
  const news = others.filter(({ isQuestion }) => !isQuestion)
  const groups = [
    ...messages.filter(standsAlone).map((message) => [message]),
    ...joinQuestions(others.filter(({ isQuestion }) => isQuestion)),
    ...(['joji', 'jejen'] as const).map((who) =>
      news.filter((message) => message.who === who),
    ),
  ]
  return groups.flatMap((group) => {
    const notice = joinOf(group)
    return notice ? [{ notice, keys: group.map(({ key }) => key) }] : []
  })
}
