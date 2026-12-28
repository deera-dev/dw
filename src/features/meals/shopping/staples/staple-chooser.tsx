import { type FormEvent, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { thingOf } from '../thing'
import { useTrackStaple } from './use-staples'

const text = messages.meals.staples

export function StapleChooser({ tracked }: { tracked: string[] }) {
  const track = useTrackStaple()
  const [newTitle, setNewTitle] = useState('')
  const isTracked = (title: string) =>
    tracked.some((each) => thingOf(each) === thingOf(title))
  const offered = [...tracked, ...text.known.filter((title) => !isTracked(title))]

  function add(event: FormEvent) {
    event.preventDefault()
    const title = newTitle.trim()
    if (!title) return
    track.mutate({ title, isTracked: true }, { onSuccess: () => setNewTitle('') })
  }

  return (
    <div className="py-3">
      <ul className="flex flex-wrap gap-2">
        {offered.map((title) => (
          <li key={title}>
            <button
              type="button"
              aria-pressed={isTracked(title)}
              disabled={track.isPending}
              onClick={() => track.mutate({ title, isTracked: !isTracked(title) })}
              className="press min-h-12 rounded-full bg-raised px-4 font-medium aria-pressed:bg-action aria-pressed:font-bold aria-pressed:text-on-action"
            >
              {title}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex items-center gap-2 pt-3">
        <Field
          className="flex-1"
          label={text.other}
          autoComplete="off"
          maxLength={80}
          value={newTitle}
          onChange={({ target }) => setNewTitle(target.value)}
        />
        <button type="submit" disabled={track.isPending} className="pill min-h-13">
          {messages.checklist.add}
        </button>
      </form>
      <FormMessage
        problem={
          track.isError
            ? `${messages.errors.notSaved}. ${describeError(track.error)}`
            : null
        }
      />
    </div>
  )
}
