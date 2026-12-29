import { useState } from 'react'
import { formatDate } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { usePeople } from '@/shared/use-people'
import type { Access } from './api'
import { PIN_LENGTH, PinField } from './pin-field'
import { PinForm } from './pin-form'
import { useUnlock } from './use-pin'

const text = messages.documents.pin
const MINUTE = 60

type UnlockFormProps = { access: Access; onForgotten: () => void }

export function UnlockForm({ access, onForgotten }: UnlockFormProps) {
  const [pin, setPin] = useState('')
  const people = usePeople()
  const unlock = useUnlock()
  const { changedBy, changedAt, lockedSeconds } = access
  const maker = people.find(({ id, isMe }) => id === changedBy && !isMe)

  return (
    <div className="flex flex-col gap-2">
      {maker && changedAt ? (
        <p className="pb-2 text-muted">
          {text.madeBy(maker.name, formatDate(toDateKey(new Date(changedAt))))}
        </p>
      ) : null}
      {lockedSeconds > 0 ? (
        <p role="alert">{text.wait(Math.ceil(lockedSeconds / MINUTE))}</p>
      ) : (
        <PinForm
          submit={text.open}
          onSubmit={() =>
            pin.length < PIN_LENGTH ? text.missing : unlock.mutateAsync(pin)
          }
          onRefused={() => setPin('')}
        >
          <PinField
            label={text.label}
            value={pin}
            isHidden
            autoFocus
            submitsWhenFull
            onChange={setPin}
          />
        </PinForm>
      )}
      <button
        type="button"
        onClick={onForgotten}
        className="press min-h-11 self-center rounded-full px-6 font-bold text-muted"
      >
        {text.forgotten}
      </button>
    </div>
  )
}
