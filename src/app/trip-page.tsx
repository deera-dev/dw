import { TripSaving } from '@/features/finance/assistant/trip-saving-panel'
import { PlanPage } from '@/features/travel/plan-page'

export function TripPage() {
  return (
    <PlanPage
      renderSaving={({ budget, planned_date: date }) =>
        budget ? <TripSaving budget={budget} date={date} /> : null
      }
    />
  )
}
