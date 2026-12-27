import { messages } from '@/shared/messages'
import { LoadError } from '@/shared/ui/load-error'
import { useRecentPressures, useRecentWeights, useTodayWater } from '../use-health'
import { PressureSection } from './pressure-section'
import { SmokingSection } from './smoking-section'
import { WaterSection } from './water-section'
import { WeightSection } from './weight-section'

export function BodyPage() {
  const queries = [useTodayWater(), useRecentWeights(), useRecentPressures()]
  return (
    <div className="pb-8">
      {queries.some(({ isError }) => isError) ? (
        <div className="px-gutter pt-3">
          <LoadError />
        </div>
      ) : null}
      <WaterSection />
      <PressureSection />
      <WeightSection />
      <SmokingSection />
      <p className="px-gutter pt-7 text-muted">{messages.health.generalGuide}</p>
    </div>
  )
}
