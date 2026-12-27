import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { useAccounts } from '../use-finance'
import type { MailOrigin } from './rules'
import { useChooseMailAccount } from './use-automation'

export function OriginForm({
  origin,
  onClose,
}: {
  origin: MailOrigin
  onClose: () => void
}) {
  const [accountId, setAccountId] = useState(origin.account_id)
  const { data: accounts = [] } = useAccounts()
  const chooseAccount = useChooseMailAccount()

  return (
    <EntryForm
      onSave={() =>
        accountId
          ? chooseAccount.mutateAsync({ id: origin.id, accountId })
          : messages.money.accountMissing
      }
      onClose={onClose}
    >
      <Choices
        label={messages.automation.account}
        options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
        value={accountId}
        onChange={setAccountId}
      />
      {origin.unread_count > 0 ? (
        <p className="text-muted">{messages.automation.unreadHint}</p>
      ) : null}
    </EntryForm>
  )
}
