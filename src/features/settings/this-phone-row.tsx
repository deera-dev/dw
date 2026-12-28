import { useMutation, useQuery } from '@tanstack/react-query'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { CheckRow } from '@/shared/ui/check-row'
import { FormMessage } from '@/shared/ui/form-message'
import { LIST_ITEM } from '@/shared/ui/list-row'
import { useSave } from '@/shared/use-save'
import {
  connectThisPhone,
  disconnectThisPhone,
  type PhoneState,
  readPhoneState,
  type TestResult,
  testThisPhone,
} from './push-device'

const text = messages.settings

const EXPLANATIONS: Record<PhoneState, string> = {
  waiting: text.senderNotReady,
  on: text.thisPhoneOn,
  off: text.thisPhoneOff,
  refused: text.notificationsRefused,
  'install-first': text.installFirst,
  unsupported: text.notSupported,
}

function describeTest(result: TestResult): string {
  if (result.kind === 'sent') return text.testSent
  if (result.kind === 'refused') return text.testFailures.refused(result.status)
  return text.testFailures[result.kind]
}

export function ThisPhoneRow() {
  const { data: state } = useQuery({
    queryKey: queryKeys.pushDevice,
    queryFn: readPhoneState,
  })
  const change = useSave(
    (isWanted: boolean) => (isWanted ? connectThisPhone() : disconnectThisPhone()),
    [queryKeys.pushDevice],
  )
  const test = useMutation({ mutationFn: testThisPhone })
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
      {state === 'on' ? (
        <li className={`${LIST_ITEM} flex flex-col gap-2 p-4`}>
          <button
            type="button"
            disabled={test.isPending}
            onClick={() => test.mutate()}
            className="pill"
          >
            {text.testPhone}
          </button>
          {test.isError || test.data ? (
            <p role="status">
              {test.data ? describeTest(test.data) : text.testFailures.sender}
            </p>
          ) : null}
        </li>
      ) : null}
    </>
  )
}
