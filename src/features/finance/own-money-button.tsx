import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { useSaved } from '@/shared/ui/saved-notice'
import { useSave } from '@/shared/use-save'
import { useAutomaticEntries } from './automation/use-automatic-entries'
import { MONEY_KEYS } from './money-keys'
import { markOwnMoney } from './transfer-api'

const { money, errors } = messages

type OwnMoneyButtonProps = { transactionId: string; onClose: () => void }

export function OwnMoneyButton({ transactionId, onClose }: OwnMoneyButtonProps) {
  const isAutomatic = useAutomaticEntries().has(transactionId)
  const mark = useSave(markOwnMoney, MONEY_KEYS)
  const announce = useSaved()
  if (!isAutomatic) return null

  function choose() {
    mark.mutate(transactionId, {
      onSuccess: () => {
        announce()
        onClose()
      },
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <Button quiet className="bg-raised" busy={mark.isPending} onClick={choose}>
        {money.isOwnMoney}
      </Button>
      <FormMessage
        problem={mark.isError ? `${errors.notSaved}. ${describeError(mark.error)}` : null}
      />
    </div>
  )
}
