import { messages } from '@/shared/messages'
import { useAutomaticEntries } from './use-automatic-entries'
import { useMailOrigins } from './use-automation'

const text = messages.automation

export function AutomaticNote({ recordId }: { recordId: string }) {
  const entry = useAutomaticEntries().get(recordId)
  const { data: origins = [] } = useMailOrigins()
  if (!entry) return null
  const bank = origins.find(({ id }) => id === entry.origin_id)?.bank
  return (
    <p className="text-muted">
      {text.recordedFrom(bank)} {entry.is_category_guessed ? text.guessed : null}{' '}
      {entry.is_other_account_guessed ? messages.money.otherAccountGuessed : null}
    </p>
  )
}
