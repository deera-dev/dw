import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { useSaved } from '@/shared/ui/saved-notice'
import { useSave } from '@/shared/use-save'
import type { Transfer } from './account-balance'
import { useMailDirections } from './automation/use-automatic-entries'
import { MONEY_KEYS } from './money-keys'
import { correctTransfer } from './transfer-api'
import { useAccounts } from './use-finance'

const { money, errors } = messages

type TransferCorrectionProps = { transfer: Transfer; onClose: () => void }

export function TransferCorrection({ transfer, onClose }: TransferCorrectionProps) {
  const { data: accounts = [] } = useAccounts()
  const { directions: mails, isPending } = useMailDirections(transfer.id)
  const correct = useSave(correctTransfer, MONEY_KEYS)
  const announce = useSaved()
  const nameOf = (id: string) => accounts.find((account) => account.id === id)?.name ?? ''
  const isPair = mails.length === 2
  const directions = mails.length > 0 ? mails : (['in', 'out'] as const)
  const choices = isPair
    ? [{ direction: null, label: money.isTwoRecords }]
    : directions.map((direction) => ({
        direction,
        label: direction === 'in' ? money.isIncome : money.isExpense,
      }))

  function choose(direction: 'in' | 'out' | null) {
    correct.mutate(
      { id: transfer.id, direction },
      {
        onSuccess: () => {
          announce()
          onClose()
        },
      },
    )
  }

  if (isPending) return null
  return (
    <div className="flex flex-col gap-3">
      <p>{money.transferMeaning}</p>
      {isPair ? (
        <p className="text-muted">
          {money.twoRecordsHint(
            nameOf(transfer.from_account_id),
            nameOf(transfer.to_account_id),
          )}
        </p>
      ) : null}
      <div className="flex gap-2">
        {choices.map(({ direction, label }) => (
          <Button
            key={label}
            quiet
            className="bg-raised"
            busy={correct.isPending}
            onClick={() => choose(direction)}
          >
            {label}
          </Button>
        ))}
      </div>
      <FormMessage
        problem={
          correct.isError ? `${errors.notSaved}. ${describeError(correct.error)}` : null
        }
      />
    </div>
  )
}
