import { useState } from 'react'
import { messages } from '@/shared/messages'
import { EntryForm } from '@/shared/ui/entry-form'
import { AccountPicker } from '../account-picker'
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
      <AccountPicker
        label={messages.automation.account}
        value={accountId}
        onChange={setAccountId}
      />
      {origin.unread_count > 0 ? (
        <p className="text-muted">{messages.automation.unreadHint}</p>
      ) : null}
    </EntryForm>
  )
}
