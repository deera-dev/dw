import { type FormEvent, type ReactNode, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from './button'
import { FormMessage } from './form-message'
import { goToNextField } from './next-field'
import { RemoveButton } from './remove-button'
import { SaveBar } from './save-bar'
import { useSaved } from './saved-notice'

type Result = string | Promise<unknown>

type EntryFormProps = {
  onSave: () => Result
  onClose: () => void
  onRemoved?: (() => void) | undefined
  removal?: { question: string; remove: () => Promise<unknown> } | null | undefined
  saysSaved?: boolean
  children: ReactNode
}

export function EntryForm({
  onSave,
  onClose,
  onRemoved = onClose,
  removal = null,
  saysSaved = true,
  children,
}: EntryFormProps) {
  const announce = useSaved()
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
      else {
        if (saysSaved) announce()
        onClose()
      }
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
    <form
      onSubmit={submit}
      onChange={() => setProblem(null)}
      onKeyDown={goToNextField}
      noValidate
      className="flex flex-col gap-4"
    >
      {children}
      {removal ? (
        <RemoveButton
          question={removal.question}
          busy={busy === 'removing'}
          onRemove={() => run('removing', removal.remove)}
        />
      ) : null}
      <SaveBar>
        <FormMessage problem={problem} />
        <Button type="submit" busy={busy === 'saving'}>
          {messages.actions.save}
        </Button>
      </SaveBar>
    </form>
  )
}
