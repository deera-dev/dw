import { type FormEvent, useRef, useState } from 'react'
import { BothCats } from '@/shared/cats/both-cats'
import { messages } from '@/shared/messages'
import type { PersonKey } from '@/shared/people'
import { personBase, personFill } from '@/shared/person-classes'
import { useSessionStore } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { emailOf } from '@/shared/username'
import { readLastPerson, saveLastPerson } from './last-person'

const PEOPLE: PersonKey[] = ['denny', 'wulan']

function PersonPanel({
  person,
  chosen,
  onChoose,
}: {
  person: PersonKey
  chosen: boolean
  onChoose: () => void
}) {
  return (
    <label
      className={`press flex flex-1 cursor-pointer items-end rounded-panel p-gutter font-extrabold text-title has-focus-visible:outline-3 has-focus-visible:outline-ink has-focus-visible:-outline-offset-6 ${
        chosen ? personFill[person] : `${personBase[person]} text-muted`
      }`}
    >
      <input
        type="radio"
        name="person"
        className="sr-only"
        checked={chosen}
        onChange={onChoose}
      />
      {messages.people[person]}
    </label>
  )
}

export function LoginPage() {
  const signIn = useSessionStore((state) => state.signIn)
  const [person, setPerson] = useState(readLastPerson)
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const passwordInput = useRef<HTMLInputElement>(null)

  function choose(next: PersonKey) {
    setPerson(next)
    setProblem(null)
    passwordInput.current?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!person) return setProblem(messages.login.personMissing)
    if (!password) return setProblem(messages.login.passwordMissing)
    setBusy(true)
    const refusal = await signIn(emailOf(person), password)
    if (refusal) setProblem(refusal)
    else saveLastPerson(person)
    setBusy(false)
  }

  return (
    <main className="mx-auto min-h-dvh max-w-120">
      <h1 className="sr-only">{messages.login.submit}</h1>
      <form onSubmit={submit} noValidate>
        <fieldset>
          <legend className="sr-only">{messages.login.who}</legend>
          <div className="flex h-[42dvh] min-h-52 gap-3 px-gutter pt-[calc(1.25rem+env(safe-area-inset-top))]">
            {PEOPLE.map((key) => (
              <PersonPanel
                key={key}
                person={key}
                chosen={person === key}
                onChoose={() => choose(key)}
              />
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-4 px-gutter py-6">
          <input
            type="text"
            autoComplete="username"
            value={person ?? ''}
            readOnly
            tabIndex={-1}
            aria-hidden
            className="sr-only"
          />
          <Field
            ref={passwordInput}
            label={messages.login.password}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={problem}
          />
          <Button type="submit" busy={busy}>
            {messages.login.submit}
          </Button>
        </div>
      </form>
      <BothCats />
    </main>
  )
}
