import { useNavigation } from '@react-navigation/native'
import { View } from 'react-native'
import { useTodayMeals } from '../../features/meal-plan/hooks/useMealPlan'
import { useTodayReminders } from '../../features/reminders/hooks/useReminders'
import { formatTime } from '../../shared/lib/format'
import { messages } from '../../shared/messages'
import DetailRow from '../../shared/ui/DetailRow'
import SectionTitle from '../../shared/ui/SectionTitle'
import type { TabNavigation } from '../AppTabs'

const MEAL_ORDER = ['sarapan', 'siang', 'malam'] as const

export default function TodayList() {
  const navigation = useNavigation<TabNavigation>()
  const { data: meals } = useTodayMeals()
  const { data: reminders } = useTodayReminders()
  const openMeals = () => navigation.navigate(messages.tabs.meals)
  const openCalendar = () => navigation.navigate(messages.tabs.calendar)

  return (
    <View className="px-5">
      <SectionTitle title={messages.home.today} />
      {MEAL_ORDER.map((type) => {
        const meal = meals?.find((candidate) => candidate.meal_type === type)
        if (!meal?.menu_description) return null
        return (
          <DetailRow
            key={type}
            label={messages.mealTypes[type]}
            value={meal.menu_description}
            onPress={openMeals}
          />
        )
      })}
      {meals?.length === 0 ? (
        <DetailRow
          label={messages.home.noMealsLabel}
          value={messages.home.noMeals}
          onPress={openMeals}
        />
      ) : null}
      {reminders?.map((reminder) => (
        <DetailRow
          key={`${reminder.reminder_id}-${reminder.occurs_at}`}
          label={formatTime(reminder.occurs_at)}
          value={reminder.title}
          onPress={openCalendar}
        />
      ))}
      {reminders?.length === 0 ? (
        <DetailRow
          label={messages.home.noRemindersLabel}
          value={messages.home.noReminders}
          onPress={openCalendar}
        />
      ) : null}
    </View>
  )
}
