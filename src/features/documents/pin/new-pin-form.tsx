import { useState } from 'react'
import { messages } from '@/shared/messages'
import { useSessionStore } from '@/shared/session/session-store'
import { Field } from '@/shared/ui/field'
import { PIN_LENGTH, PinField } from './pin-field'
import { PinForm, SignInRefused } from './pin-form'
import { useSetPin } from './use-pin'

const text = messages.documents.pin

type NewPinFormProps = {
  proof: 'none' | 'pin' | 'password'
  onDone?: () => void
}

export function NewPinForm({ proof, onDone }: NewPinFormProps) {
  const email = useSessionStore((state) => state.session?.user.email ?? '')
  const signIn = useSessionStore((state) => state.signIn)
  const setPin = useSetPin()
  const [known, setKnown] = useState('')
  const [next, setNext] = useState('')

  async function replaceForgotten() {
    const refusal = await signIn(email, known)
    if (refusal) throw new SignInRefused(refusal)
    return setPin.mutateAsync({ next })
  }

  function save() {
    if (proof === 'pin' && known.length < PIN_LENGTH) return text.oldMissing
    if (proof === 'password' && !known) return messages.login.passwordMissing
    if (next.length < PIN_LENGTH) return text.newMissing
    if (proof === 'password') return replaceForgotten()
    return setPin.mutateAsync({ next, ...(proof === 'pin' && { current: known }) })
  }

  return (
    <PinForm submit={text.save} onSubmit={save} {...(onDone && { onDone })}>
      <p className="text-muted">{text.shared}</p>
      {proof === 'pin' ? (
        <PinField label={text.old} value={known} isHidden onChange={setKnown} />
      ) : null}
      {proof === 'password' ? (
        <Field
          type="password"
          autoComplete="off"
          label={text.password}
          value={known}
          onChange={({ target }) => setKnown(target.value)}
        />
      ) : null}
      <PinField label={text.new} value={next} onChange={setNext} />
    </PinForm>
  )
}
