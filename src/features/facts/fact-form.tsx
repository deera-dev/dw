import { useState } from 'react'
import { type FactKind, guessRule } from '@/shared/household-fact'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import type { Fact } from './api'
import { type FactValues, findProblem, toRow, valuesOf } from './fact-values'
import { useAddFact, useRemoveFact, useUpdateFact } from './use-facts'

const text = messages.facts
const REPEATS = [1, 3, 6, 12]

type FactFormProps = { edited: Fact | undefined; starter: string; onClose: () => void }

export function FactForm({ edited, starter, onClose }: FactFormProps) {
  const userId = useUserId()
  const [values, setValues] = useState(() => valuesOf(edited, starter))
  const [isKindChosen, setIsKindChosen] = useState(Boolean(edited))
  const addFact = useAddFact()
  const updateFact = useUpdateFact()
  const removeFact = useRemoveFact()
  const { title, kind, detail, due, last, repeat } = values
  const change = (patch: Partial<FactValues>) =>
    setValues((before) => ({ ...before, ...patch }))
  const repeats = [...new Set([...REPEATS, ...(repeat ? [repeat] : [])])]

  function rename(next: string) {
    const { kind: guessed, repeatMonths } = guessRule(next)
    change({
      title: next,
      ...(!isKindChosen && { kind: guessed, repeat: repeatMonths }),
    })
  }

  function choose(next: FactKind) {
    setIsKindChosen(true)
    change({ kind: next })
  }

  function save() {
    const problem = findProblem(values)
    if (problem) return problem
    const row = toRow(values, edited)
    return edited
      ? updateFact.mutateAsync({ id: edited.id, patch: row })
      : addFact.mutateAsync({ ...row, created_by: userId })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${text.remove} ${edited.title}`,
          remove: () => removeFact.mutateAsync(edited.id),
        }
      }
    >
      <Field
        label={text.what}
        autoComplete="off"
        value={title}
        onChange={({ target }) => rename(target.value)}
      />
      <Choices
        label={text.kind}
        options={Object.entries(text.kinds).map(([value, label]) => ({
          value: value as FactKind,
          label,
        }))}
        value={kind}
        onChange={choose}
      />
      {kind === 'service' || kind === 'vaccination' ? (
        <Field
          type="date"
          label={text.lastOn}
          max={toDateKey(new Date())}
          value={last}
          onChange={({ target }) => change({ last: target.value })}
        />
      ) : null}
      {kind === 'service' ? (
        <Choices
          label={text.repeat}
          options={repeats.map((count) => ({
            value: String(count),
            label: text.months(count),
          }))}
          value={repeat ? String(repeat) : null}
          onChange={(count) => change({ repeat: Number(count) })}
        />
      ) : null}
      {kind === 'document' || kind === 'vaccination' ? (
        <Field
          type="date"
          label={kind === 'document' ? text.endsOn : text.nextOn}
          value={due}
          onChange={({ target }) => change({ due: target.value })}
        />
      ) : null}
      {kind === 'size' || kind === 'preference' || kind === 'other' ? (
        <Field
          label={text.detail}
          autoComplete="off"
          value={detail}
          onChange={({ target }) => change({ detail: target.value })}
        />
      ) : null}
    </EntryForm>
  )
}
