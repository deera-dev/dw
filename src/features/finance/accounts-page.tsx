import type { Tables } from '@/lib/database.types'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Figure } from '@/shared/ui/figure'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import {
  type AccountType,
  computeAccountBalance,
  computeTotalWealth,
} from './account-balance'
import { AccountForm } from './account-form'
import { useAccounts, useAllTransactions } from './use-finance'

export const NEW_ACCOUNT = 'account-new'

function AccountRow({
  account,
  balance,
  onOpen,
}: {
  account: Tables<'accounts'>
  balance: number
  onOpen: () => void
}) {
  return (
    <li className="border-line border-b">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-15 w-full items-center gap-4 px-gutter py-2.5 text-left -outline-offset-3 active:bg-raised"
      >
        <span className="min-w-0 flex-1">
          <span className="block break-words font-bold">{account.name}</span>{' '}
          <span className="text-faint text-sm">
            {messages.money.accountTypes[account.type as AccountType]}
          </span>
        </span>{' '}
        <span className="shrink-0 font-bold">{formatRupiah(balance)}</span>
      </button>
    </li>
  )
}

export function AccountsPage() {
  const { overlay, open, close } = useOverlay()
  const { data: accounts, isError } = useAccounts()
  const { data: transactions } = useAllTransactions()
  const edited = accounts?.find(({ id }) => id === overlay)

  return (
    <>
      {accounts && transactions && accounts.length > 0 ? (
        <>
          <div className="px-gutter pt-5 pb-3">
            <Figure
              label={messages.money.allAccounts}
              value={formatRupiah(computeTotalWealth(accounts, transactions))}
            />
          </div>
          <ul>
            {accounts.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                balance={computeAccountBalance(account, transactions)}
                onOpen={() => open(account.id)}
              />
            ))}
          </ul>
        </>
      ) : null}
      <div className="px-gutter">
        {isError ? <LoadError /> : null}
        {accounts?.length === 0 ? (
          <p className="py-6 text-muted">{messages.money.noAccounts}</p>
        ) : null}
      </div>
      <PageAction>
        <Button onClick={() => open(NEW_ACCOUNT)}>{messages.actions.addAccount}</Button>
      </PageAction>
      <Sheet
        title={edited ? messages.money.editAccount : messages.money.newAccount}
        open={overlay === NEW_ACCOUNT || Boolean(edited)}
        onClose={close}
      >
        <AccountForm edited={edited} onClose={close} />
      </Sheet>
    </>
  )
}
