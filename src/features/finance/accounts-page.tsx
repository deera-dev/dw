import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Figure } from '@/shared/ui/figure'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import {
  ACCOUNT_TYPE_OPTIONS,
  type Account,
  type AccountType,
  computeAccountBalance,
  computeTotalWealth,
  isBalanceUnknown,
  listUnknownBalances,
} from './account-balance'
import { AccountForm } from './account-form'
import { NEW_ACCOUNT } from './account-picker'
import { AutomationLink } from './automation/automation-link'
import { useAccounts, useAllTransactions, useTransfers } from './use-finance'

const ACCOUNT_TYPES = ACCOUNT_TYPE_OPTIONS.map((value) => ({
  value,
  label: messages.money.accountTypes[value],
}))

export function AccountsPage() {
  const { overlay, open, close } = useOverlay()
  const { data: accounts, isError } = useAccounts()
  const { data: transactions } = useAllTransactions()
  const { data: transfers } = useTransfers()
  const balanceOf = (account: Account) =>
    computeAccountBalance(account, transactions ?? [], transfers)
  const { field, found } = useListSearch(accounts, {
    id: 'accounts',
    label: messages.money.searchAccounts,
    textOf: ({ name }) => name,
    sorts: [
      { value: 'usual', label: messages.list.usual, compare: () => 0 },
      {
        value: 'largest',
        label: messages.list.largest,
        compare: (a, b) =>
          Number(isBalanceUnknown(a)) - Number(isBalanceUnknown(b)) ||
          balanceOf(b) - balanceOf(a),
      },
      {
        value: 'name',
        label: messages.list.name,
        compare: (a, b) => a.name.localeCompare(b.name),
      },
    ],
    filters: [
      {
        id: 'type',
        label: messages.money.accountKind,
        options: ACCOUNT_TYPES,
        test: ({ type }, value) => type === value,
      },
    ],
  })
  const edited = accounts?.find(({ id }) => id === overlay)
  const total = computeTotalWealth(accounts ?? [], transactions ?? [], transfers)
  const unknown = listUnknownBalances(accounts ?? [])

  return (
    <>
      {accounts && transactions && accounts.length > 0 ? (
        <>
          <div className="px-gutter pt-5 pb-3">
            <Figure
              label={messages.money.allAccounts}
              value={total === null ? messages.money.balanceUnknown : formatRupiah(total)}
            />
            {total !== null && unknown.length > 0 ? (
              <p className="text-muted">{messages.money.withoutUnknown(unknown)}</p>
            ) : null}
          </div>
          <div className="px-gutter pb-3">
            {field}
            {found?.length === 0 ? (
              <p className="pt-4 text-muted">{messages.list.nothing}</p>
            ) : null}
          </div>
          <ul>
            {found?.map((account) => (
              <ListRow
                key={account.id}
                title={account.name}
                detail={messages.money.accountTypes[account.type as AccountType]}
                value={
                  isBalanceUnknown(account)
                    ? messages.money.balanceUnknown
                    : formatRupiah(balanceOf(account))
                }
                onOpen={() => open(account.id)}
              />
            ))}
          </ul>
        </>
      ) : null}
      <AutomationLink />
      {(accounts && transactions) || isError ? null : <LoadingRows />}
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
        <AccountForm
          edited={edited}
          currentBalance={
            edited && (isBalanceUnknown(edited) || !transactions || !transfers)
              ? null
              : edited
                ? balanceOf(edited)
                : 0
          }
          onClose={close}
        />
      </Sheet>
    </>
  )
}
