import { Checklist } from '@/shared/checklist/checklist'
import { describeError } from '@/shared/describe-error'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { LoadError } from '@/shared/ui/load-error'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { usePregnancy } from '../use-health'
import { ContactsSection } from './contacts-section'
import { CycleSummary, PregnancySummary } from './summaries'
import { TrackingForm } from './tracking-form'
import {
  usePregnancyItemActions,
  usePregnancyItems,
  useSavePregnancy,
} from './use-pregnancy'

const EDIT = 'pregnancy-edit'

export function PregnancyPage() {
  const { overlay, open, close } = useOverlay()
  const people = usePeople()
  const { data: tracked, isError, isPending } = usePregnancy()
  const { data: items } = usePregnancyItems()
  const savePregnancy = useSavePregnancy(tracked?.id)
  const itemActions = usePregnancyItemActions()
  if (isError) {
    return (
      <div className="px-gutter pt-3">
        <LoadError />
      </div>
    )
  }
  if (isPending) return null

  const isOn = Boolean(tracked?.is_enabled)
  const editor = people.find(({ id }) => id === tracked?.updated_by)?.name

  return (
    <div className="pb-8">
      {isOn && tracked?.tracking_mode === 'siklus' && tracked.last_period_date ? (
        <CycleSummary
          lastPeriod={tracked.last_period_date}
          length={tracked.cycle_length_days}
          isSaving={savePregnancy.isPending}
          onStartedToday={() =>
            savePregnancy.mutate({ last_period_date: toDateKey(new Date()) })
          }
        />
      ) : null}
      {isOn && tracked?.tracking_mode === 'hamil' && tracked.pregnancy_start_date ? (
        <PregnancySummary lastPeriod={tracked.pregnancy_start_date} />
      ) : null}
      <div className="flex flex-col gap-3 px-gutter pt-4">
        <FormMessage
          problem={
            savePregnancy.isError
              ? `${messages.errors.notSaved}. ${describeError(savePregnancy.error)}`
              : null
          }
        />
        {isOn ? null : <p className="text-muted">{messages.pregnancy.off}</p>}
        <Button
          {...(isOn && { quiet: true, className: 'bg-raised' })}
          onClick={() => open(EDIT)}
        >
          {isOn ? messages.pregnancy.change : messages.pregnancy.start}
        </Button>
        {isOn && editor ? (
          <p className="text-faint text-sm">{messages.pregnancy.changedBy(editor)}</p>
        ) : null}
      </div>
      {isOn ? (
        <>
          <Checklist
            title={messages.pregnancy.preparation}
            items={items}
            commonItems={messages.pregnancy.commonItems}
            actions={itemActions}
          />
          <ContactsSection />
        </>
      ) : null}
      <Sheet
        title={messages.pregnancy.whatToTrack}
        open={overlay === EDIT}
        onClose={close}
      >
        <TrackingForm tracked={tracked ?? undefined} onClose={close} />
      </Sheet>
    </div>
  )
}
