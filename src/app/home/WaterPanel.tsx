import { View } from 'react-native'
import {
  useAddWaterGlass,
  useTodayWaterAllProfiles,
} from '../../features/health/hooks/useHealth'
import { showAlert } from '../../shared/lib/confirm'
import { describeError } from '../../shared/lib/describeError'
import { formatTime } from '../../shared/lib/format'
import { waterProgress } from '../../shared/lib/hydration'
import type { Person } from '../../shared/lib/people'
import { messages } from '../../shared/messages'
import { PERSON_BASE, PERSON_FILL } from '../../shared/theme/personClasses'
import Button from '../../shared/ui/Button'
import { Text } from '../../shared/ui/Text'

export default function WaterPanel({ person }: { person: Person }) {
  const { data: logs = [] } = useTodayWaterAllProfiles()
  const addWater = useAddWaterGlass(person.id)
  const mine = logs.filter((log) => log.created_by === person.id)
  const glasses = mine.reduce((sum, log) => sum + log.amount_glasses, 0)
  const lastDrink = mine
    .map((log) => log.recorded_at)
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0]
  const target = person.profile.daily_water_target_glasses
  const { fill, missing, isLate } = waterProgress(glasses, target, new Date().getHours())

  function drink() {
    addWater.mutate(1, {
      onError: (error) => showAlert(messages.errors.notSaved, describeError(error)),
    })
  }

  return (
    <View className={`min-h-[236px] flex-1 ${PERSON_BASE[person.key]}`}>
      <View
        className={`absolute inset-x-0 bottom-0 ${PERSON_FILL[person.key]}`}
        style={{ height: `${fill * 100}%` }}
      />
      <View className="flex-1 justify-between gap-3 px-5 py-4">
        <Text className="font-bold">{person.name}</Text>
        <View
          accessible
          accessibilityLabel={`${person.name}, ${glasses} ${messages.home.ofGlasses(target)}`}
        >
          <Text className="font-heavy text-panel">{glasses}</Text>
          <Text>{messages.home.ofGlasses(target)}</Text>
          {isLate ? (
            <Text className="font-bold">{messages.home.glassesMissing(missing)}</Text>
          ) : null}
        </View>
        {person.isMe ? (
          <Button
            label={messages.home.drink}
            onPress={drink}
            disabled={addWater.isPending}
          />
        ) : (
          <Text>
            {lastDrink
              ? messages.home.lastDrink(formatTime(lastDrink))
              : messages.home.noDrink}
          </Text>
        )}
      </View>
    </View>
  )
}
