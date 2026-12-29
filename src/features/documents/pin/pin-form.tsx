import { type FormEvent, type ReactNode, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import type { PinAnswer } from './api'

const text = messages.documents.pin

export class SignInRefused extends Error {}

type PinFormProps = {
  submit: string
  onSubmit: () => string | Promise<PinAnswer>
  onDone?: () => void
  onRefused?: () => void
  children: ReactNode
}

export function PinForm({ submit, onSubmit, onDone, onRefused, children }: PinFormProps) {
  const [problem, setProblem] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  async function send(event: FormEvent) {
    event.preventDefault()
    if (isBusy) return
    const answer = onSubmit()
    if (typeof answer === 'string') return setProblem(answer)
    setProblem(null)
    setIsBusy(true)
    try {
      const result = await answer
      if (result === 'right') onDone?.()
      else {
        setProblem(text.answers[result])
        onRefused?.()
      }
    } catch (error) {
      setProblem(error instanceof SignInRefused ? error.message : describeError(error))
    }
    setIsBusy(false)
  }

  return (
    <form
      onSubmit={send}
      onChange={() => setProblem(null)}
      noValidate
      className="flex flex-col gap-4"
    >
      {children}
      <FormMessage problem={problem} />
      <Button type="submit" busy={isBusy}>
        {submit}
      </Button>
    </form>
  )
}
