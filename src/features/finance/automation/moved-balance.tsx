import { useNavigate } from '@tanstack/react-router'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { computeAccountBalance, isBalanceUnknown } from '../account-balance'
import { useAccounts, useAllTransactions, useTransfers } from '../use-finance'

const text = messages.automation

type MovedBalanceProps = { accountId: string; onClose: () => void }

export function MovedBalance({ accountId, onClose }: MovedBalanceProps) {
  const navigate = useNavigate()
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()
  const { data: transfers = [] } = useTransfers()
  const account = accounts.find(({ id }) => id === accountId)
  if (!account) return null
  const isUnknown = isBalanceUnknown(account)
  const balance = formatRupiah(computeAccountBalance(account, transactions, transfers))

  return (
    <div className="flex flex-col gap-4">
      <p role="status">
        {isUnknown
          ? text.balanceStillUnknown(account.name)
          : text.balanceAfterMove(account.name, balance)}
      </p>
      <Button onClick={onClose}>{text.balanceRight}</Button>
      <Button
        quiet
        className="bg-raised"
        onClick={() =>
          navigate({
            to: '/money/accounts',
            replace: true,
            state: { overlay: accountId },
          })
        }
      >
        {isUnknown ? text.fillBalance : text.correctBalance}
      </Button>
    </div>
  )
}
