import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { useTodayWater } from '../use-health'
import { WaterPanel } from '../water-panel'
import { LogSheet } from './log-sheet'
import { Metric } from './metric'
import { RemoveLogSheet } from './remove-log-sheet'

const LOGS = 'water-logs'

export function WaterSection() {
  const { open } = useOverlay()
  const people = usePeople()
  const userId = useUserId()
  const { data: logs = [] } = useTodayWater()
  const entries = logs
    .filter((log) => log.created_by === userId)
    .map((log) => ({
      id: log.id,
      time: log.recorded_at,
      label: messages.health.glasses(log.amount_glasses),
    }))

  return (
    <Metric title={messages.health.water} onShowLogs={() => open(LOGS)}>
      <div className="flex min-h-59 gap-3 px-gutter">
        {people.map((person) => (
          <WaterPanel key={person.id} person={person} />
        ))}
      </div>
      <LogSheet name={LOGS} title={messages.health.waterLogs} entries={entries} />
      <RemoveLogSheet table="water_logs" entries={entries} />
    </Metric>
  )
}
