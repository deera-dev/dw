import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { formatDay } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import type { Staple } from './api'
import { StapleChooser } from './staple-chooser'
import { useAnswerStaple, useStaples } from './use-staples'

const text = messages.meals.staples

function describe({ lastBought, lastsDays, isOnList }: Staple): string {
  if (isOnList) return text.onList
  const today = toDateKey(new Date())
  return [
    lastsDays === null ? text.learning : text.usually(lastsDays),
    ...(lastBought ? [text.lastBought(formatDay(lastBought, today))] : []),
  ].join(', ')
}

export function StaplesPanel() {
  const { data } = useStaples()
  const answer = useAnswerStaple()
  const [isChoosing, setIsChoosing] = useState(false)
  if (!data) return null

  function renderAnswer(title: string, sign: 'out' | 'bought' | 'still') {
    return (
      <button
        type="button"
        aria-label={text[`${sign}Of`](title)}
        disabled={answer.isPending}
        onClick={() => answer.mutate({ title, sign })}
        className="pill"
      >
        {text[sign]}
      </button>
    )
  }

  return (
    <section className="panel mt-4">
      <h2 className="font-bold">{text.title}</h2>
      <p className="text-muted">{text.intro}</p>
      {isChoosing ? (
        <StapleChooser tracked={data.staples.map(({ title }) => title)} />
      ) : (
        <ul className="py-1">
          {data.staples.map((staple) => (
            <li
              key={staple.title}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2"
            >
              <span className="min-w-0 break-words">
                <span className="block font-bold">{staple.title}</span>
                <span className="block text-muted text-sm">{describe(staple)}</span>
              </span>
              <span className="flex gap-2">
                {renderAnswer(staple.title, staple.isOnList ? 'still' : 'out')}
                {renderAnswer(staple.title, 'bought')}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-expanded={isChoosing}
        onClick={() => setIsChoosing(!isChoosing)}
        className="press min-h-12 w-full rounded-full font-bold"
      >
        {isChoosing ? text.chosen : text.choose}
      </button>
      <FormMessage
        problem={
          answer.isError
            ? `${messages.errors.notSaved}. ${describeError(answer.error)}`
            : null
        }
      />
    </section>
  )
}
