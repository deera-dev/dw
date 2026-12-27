import { TripSaving } from '@/features/finance/assistant/trip-saving-panel'
import { PlanPage } from '@/features/travel/plan-page'
import { TripReminder } from './trip-reminder'

export function TripPage() {
  return (
    <PlanPage
      renderSaving={(plan) => (
        <>
          <TripReminder plan={plan} />
          {plan.budget ? (
            <TripSaving budget={plan.budget} date={plan.planned_date} />
          ) : null}
        </>
      )}
    />
  )
}
