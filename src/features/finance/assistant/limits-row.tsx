import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ListRow } from '@/shared/ui/list-row'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { LimitsForm } from './limits-form'
import { useAssistantSettings } from './use-assistant'

const LIMITS = 'purchase-limits'
const text = messages.assistant

export function LimitsRow() {
  const { overlay, open, close } = useOverlay()
  const { data: settings } = useAssistantSettings()
  if (!settings) return null
  const { agreement_above: above, exempt_categories: exempt } = settings
  return (
    <>
      <ul className="pt-4">
        <ListRow
          title={text.limits}
          value={above ? formatRupiah(above) : text.noLimit}
          onOpen={() => open(LIMITS)}
        />
      </ul>
      <Sheet title={text.limits} open={overlay === LIMITS} onClose={close}>
        <LimitsForm above={above} exempt={exempt} onClose={close} />
      </Sheet>
    </>
  )
}
