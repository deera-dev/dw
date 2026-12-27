import { useQuery } from '@tanstack/react-query'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { CheckRow } from '@/shared/ui/check-row'
import { FormMessage } from '@/shared/ui/form-message'
import { useSave } from '@/shared/use-save'
import {
  connectThisPhone,
  disconnectThisPhone,
  isPushOffered,
  type PhoneState,
  readPhoneState,
} from './push-device'

const text = messages.settings

const EXPLANATIONS: Record<PhoneState, string> = {
  on: text.thisPhoneOn,
  off: text.thisPhoneOff,
  refused: text.notificationsRefused,
  'install-first': text.installFirst,
  unsupported: text.notSupported,
}

export function ThisPhoneRow() {
  const { data: state } = useQuery({
    queryKey: queryKeys.pushDevice,
    queryFn: readPhoneState,
    enabled: isPushOffered,
  })
  const change = useSave(
    (isWanted: boolean) => (isWanted ? connectThisPhone() : disconnectThisPhone()),
    [queryKeys.pushDevice],
  )
  if (!state) return null

  return (
    <>
      <CheckRow
        label={text.thisPhone}
        detail={EXPLANATIONS[state]}
        checked={state === 'on'}
        disabled={change.isPending || (state !== 'on' && state !== 'off')}
        onChange={(isWanted) => change.mutate(isWanted)}
      />
      {change.isError ? (
        <li className="px-gutter pb-3">
          <FormMessage
            problem={`${messages.errors.notSaved}. ${describeError(change.error)}`}
          />
        </li>
      ) : null}
    </>
  )
}
