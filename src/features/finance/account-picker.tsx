import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { LoadError } from '@/shared/ui/load-error'
import { useOverlay } from '@/shared/use-overlay'
import { useAccounts } from './use-finance'

export const NEW_ACCOUNT = 'account-new'

type AccountPickerProps = {
  label: string
  value: string | null
  except?: string | null
  onChange: (accountId: string) => void
}

export function AccountPicker({
  label,
  value,
  except = null,
  onChange,
}: AccountPickerProps) {
  const navigate = useNavigate()
  const { overlay } = useOverlay()
  const { data: accounts, isError } = useAccounts()
  if (!accounts) {
    return isError ? <LoadError /> : <p className="text-muted">{messages.loading}</p>
  }

  const options = accounts
    .filter(({ id }) => id !== except)
    .map(({ id, name }) => ({ value: id, label: name }))
  if (options.length > 0) {
    return <Choices label={label} options={options} value={value} onChange={onChange} />
  }

  return (
    <div className="flex flex-col gap-2">
      <p>{except ? messages.money.otherAccountFirst : messages.money.accountFirst}</p>
      <Button
        quiet
        className="bg-raised"
        onClick={() =>
          navigate({
            to: '/money/accounts',
            replace: Boolean(overlay),
            state: { overlay: NEW_ACCOUNT },
          })
        }
      >
        {messages.actions.addAccount}
      </Button>
    </div>
  )
}
