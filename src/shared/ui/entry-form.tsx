import { type FormEvent, type ReactNode, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from './button'
import { FormMessage } from './form-message'
import { RemoveButton } from './remove-button'

type Result = string | Promise<unknown>

type EntryFormProps = {
  onSave: () => Result
  onClose: () => void
  onRemoved?: (() => void) | undefined
  removal?: { question: string; remove: () => Promise<unknown> } | null | undefined
  children: ReactNode
}

export function EntryForm({
  onSave,
  onClose,
  onRemoved = onClose,
  removal = null,
  children,
}: EntryFormProps) {
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState<'saving' | 'removing' | null>(null)

  async function run(step: 'saving' | 'removing', action: () => Result) {
    if (busy) return
    const result = action()
    if (typeof result === 'string') return setProblem(result)
    setProblem(null)
    setBusy(step)
    try {
      const refusal = await result
      if (typeof refusal === 'string') setProblem(refusal)
      else if (step === 'removing') onRemoved()
      else onClose()
    } catch (error) {
      const failure =
        step === 'saving' ? messages.errors.notSaved : messages.errors.notRemoved
      setProblem(`${failure}. ${describeError(error)}`)
    }
    setBusy(null)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    run('saving', onSave)
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {children}
      <FormMessage problem={problem} />
      <div className="flex flex-col gap-1">
        <Button type="submit" busy={busy === 'saving'}>
          {messages.actions.save}
        </Button>
        {removal ? (
          <RemoveButton
            question={removal.question}
            busy={busy === 'removing'}
            onRemove={() => run('removing', removal.remove)}
          />
        ) : null}
        <Button quiet onClick={onClose}>
          {messages.actions.cancel}
        </Button>
      </div>
    </form>
  )
}
