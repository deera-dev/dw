import { View } from 'react-native'
import { useRecentWeightLogsAllProfiles } from '../../features/health/hooks/useHealth'
import { usePeople } from '../../shared/hooks/usePeople'
import { formatDecimal } from '../../shared/lib/format'
import type { Person } from '../../shared/lib/people'
import { messages } from '../../shared/messages'
import { PERSON_FILL } from '../../shared/theme/personClasses'
import type { Tables } from '../../shared/types/database'
import SectionTitle from '../../shared/ui/SectionTitle'
import { Text } from '../../shared/ui/Text'

type WeightLog = Tables<'weight_logs'>

const LOWEST_BAR = 12
const BAR_RANGE = 28

function PersonWeights({ person, logs }: { person: Person; logs: WeightLog[] }) {
  const weights = logs.map((log) => log.weight_kg)
  const latest = weights.at(-1)
  const lowest = Math.min(...weights)
  const range = Math.max(...weights) - lowest || 1

  return (
    <View className="flex-1">
      <Text className="text-muted">{person.name}</Text>
      {latest === undefined ? (
        <Text className="text-muted">{messages.home.noWeight}</Text>
      ) : (
        <>
          <Text className="font-heavy text-title">
            {messages.home.kilograms(formatDecimal(latest))}
          </Text>
          <View className="mt-2 h-10 flex-row items-end gap-1">
            {logs.map(({ id, weight_kg: weight }) => (
              <View
                key={id}
                className={`flex-1 ${PERSON_FILL[person.key]}`}
                style={{ height: LOWEST_BAR + ((weight - lowest) / range) * BAR_RANGE }}
              />
            ))}
          </View>
        </>
      )}
    </View>
  )
}

export default function WeightTrend() {
  const { people } = usePeople()
  const { data: logs } = useRecentWeightLogsAllProfiles()
  if (!logs) return null

  return (
    <View className="px-5">
      <SectionTitle title={messages.home.weight} />
      <View className="flex-row gap-6">
        {people.map((person) => (
          <PersonWeights
            key={person.id}
            person={person}
            logs={logs
              .filter((log) => log.created_by === person.id)
              .slice(0, 6)
              .reverse()}
          />
        ))}
      </View>
    </View>
  )
}
