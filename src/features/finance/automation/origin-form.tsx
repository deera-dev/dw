import { useState } from 'react'
import { messages } from '@/shared/messages'
import { EntryForm } from '@/shared/ui/entry-form'
import { AccountPicker } from '../account-picker'
import { MovedBalance } from './moved-balance'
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
  const [previousId] = useState(origin.account_id)
  const [isMoved, setIsMoved] = useState(false)
  const chooseAccount = useChooseMailAccount()

  if (isMoved && accountId)
    return <MovedBalance accountId={accountId} onClose={onClose} />

  return (
    <EntryForm
      onSave={() =>
        accountId
          ? chooseAccount.mutateAsync({ id: origin.id, accountId })
          : messages.money.accountMissing
      }
      onClose={accountId === previousId ? onClose : () => setIsMoved(true)}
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
