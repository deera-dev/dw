import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { CheckRow } from '@/shared/ui/check-row'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import { SourceCredit } from '@/shared/ui/source-credit'
import {
  DIRECT_KINDS,
  LETTER_KINDS,
  type PushKind,
  usePushPreferences,
  useSavePushPreferences,
} from './push-preferences'

const text = messages.settings

const WEATHER_SOURCES = [
  { name: 'Weather data by Open-Meteo.com', address: 'https://open-meteo.com/' },
  { name: 'CC BY 4.0', address: 'https://creativecommons.org/licenses/by/4.0/' },
]

export function NotificationsPage() {
  const { data: preferences, error } = usePushPreferences()
  const save = useSavePushPreferences()
  const problem = save.isError
    ? `${messages.errors.notSaved}. ${describeError(save.error)}`
    : error && describeError(error)

  function kindRow(kind: PushKind, muted: string[]) {
    const [label, detail] = text.kinds[kind]
    const others = muted.filter((name) => name !== kind)
    return (
      <CheckRow
        key={kind}
        label={label}
        detail={detail}
        checked={!muted.includes(kind)}
        disabled={save.isPending}
        onChange={(isWanted) =>
          save.mutate({ muted: isWanted ? others : [...others, kind] })
        }
      />
    )
  }

  function saveTime(name: 'quiet_from' | 'quiet_to', clock: string) {
    if (clock && clock !== preferences?.[name]) save.mutate({ [name]: clock })
  }

  return (
    <div className="pb-8">
      <BackTitle title={text.notifications} to="/settings" />
      <div className="px-gutter">
        <FormMessage problem={problem ?? null} />
      </div>
      {preferences ? (
        <>
          {[
            { title: text.rightAway, kinds: DIRECT_KINDS },
            { title: text.inLetters, kinds: LETTER_KINDS },
          ].map(({ title, kinds }) => (
            <section key={title}>
              <div className="px-gutter">
                <SectionTitle title={title} />
              </div>
              <ul>{kinds.map((kind) => kindRow(kind, preferences.muted))}</ul>
            </section>
          ))}
          <section>
            <div className="px-gutter">
              <SectionTitle title={text.quiet} />
              <p className="pb-3 text-muted">{text.quietHint}</p>
              <div className="flex gap-2">
                <Field
                  type="time"
                  className="min-w-0 flex-1"
                  label={text.quietFrom}
                  defaultValue={preferences.quiet_from}
                  onBlur={({ target }) => saveTime('quiet_from', target.value)}
                />
                <Field
                  type="time"
                  className="min-w-0 flex-1"
                  label={text.quietTo}
                  defaultValue={preferences.quiet_to}
                  onBlur={({ target }) => saveTime('quiet_to', target.value)}
                />
              </div>
            </div>
            <ul className="pt-3">
              <CheckRow
                label={text.hidesAmounts}
                detail={text.hidesAmountsHint}
                checked={preferences.hides_amounts}
                disabled={save.isPending}
                onChange={(isHidden) => save.mutate({ hides_amounts: isHidden })}
              />
            </ul>
          </section>
          <SourceCredit label={text.weatherSource} sources={WEATHER_SOURCES} />
        </>
      ) : null}
    </div>
  )
}
