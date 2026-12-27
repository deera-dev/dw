import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Figure } from '@/shared/ui/figure'
import { ListRow } from '@/shared/ui/list-row'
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
import { AutomationLink } from './automation/automation-link'
import { useAccounts, useAllTransactions, useTransfers } from './use-finance'

export const NEW_ACCOUNT = 'account-new'

export function AccountsPage() {
  const { overlay, open, close } = useOverlay()
  const { data: accounts, isError } = useAccounts()
  const { data: transactions } = useAllTransactions()
  const { data: transfers } = useTransfers()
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
          <ul className="divide-y divide-line border-line border-b">
            {accounts.map((account) => (
              <ListRow
                key={account.id}
                title={account.name}
                detail={messages.money.accountTypes[account.type as AccountType]}
                value={formatRupiah(
                  computeAccountBalance(account, transactions, transfers),
                )}
                onOpen={() => open(account.id)}
              />
            ))}
          </ul>
        </>
      ) : null}
      <AutomationLink />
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
