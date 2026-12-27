import { useEffect, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import type { Point } from './api'
import { hasGoogleMaps } from './google-maps'
import { isLink, readMapsLink } from './maps-link'
import { type Suggestion, searchPlaces } from './place-search'
import { readPosition } from './position'

const TYPING_PAUSE_MS = 350
const SHORTEST_SEARCH = 3
const text = messages.map

type SpotFieldProps = {
  near: Point | null
  onPick: (point: Point, name: string) => void
}

export function SpotField({ near, onPick }: SpotFieldProps) {
  const [words, setWords] = useState('')
  const [found, setFound] = useState<Suggestion[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!hasGoogleMaps || isLink(words) || words.trim().length < SHORTEST_SEARCH) {
      setFound([])
      return
    }
    let isOld = false
    const timer = setTimeout(async () => {
      try {
        const suggestions = await searchPlaces(words.trim(), near)
        if (!isOld) setFound(suggestions)
      } catch (error) {
        if (!isOld) setProblem(`${text.searchFailed}. ${describeError(error)}`)
      }
    }, TYPING_PAUSE_MS)
    return () => {
      isOld = true
      clearTimeout(timer)
    }
  }, [words, near])

  function change(next: string) {
    setProblem(null)
    setWords(next)
    if (!isLink(next)) return
    const linked = readMapsLink(next)
    if (linked) onPick(linked, linked.name)
    else setProblem(text.linkUnreadable)
  }

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true)
    setProblem(null)
    try {
      await action()
    } catch {
      setProblem(failure)
    }
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-2">
      <Field
        type="search"
        label={hasGoogleMaps ? text.searchOrPaste : text.paste}
        autoComplete="off"
        value={words}
        onChange={({ target }) => change(target.value)}
        error={problem}
      />
      {found.length > 0 ? (
        <ul className="divide-y divide-line">
          {found.map(({ id, name, address, locate }) => (
            <li key={id}>
              <button
                type="button"
                disabled={busy}
                className="min-h-13 w-full py-2 text-left active:bg-raised"
                onClick={() =>
                  run(async () => onPick(await locate(), name), text.searchFailed)
                }
              >
                <span className="block font-bold">{name}</span>{' '}
                <span className="text-faint text-sm">{address}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <Button
        quiet
        className="bg-raised"
        busy={busy}
        onClick={() =>
          run(async () => {
            const { coords } = await readPosition()
            onPick(coords, '')
          }, text.positionRefused)
        }
      >
        {text.useMyPosition}
      </Button>
    </div>
  )
}
