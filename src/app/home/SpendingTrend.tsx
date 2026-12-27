import { View } from 'react-native'
import { useMonthlySummary } from '../../features/finance/hooks/useFinance'
import { monthlySpending } from '../../features/finance/lib/monthlySpending'
import { formatShortAmount, formatShortMonth } from '../../shared/lib/format'
import { messages } from '../../shared/messages'
import SectionTitle from '../../shared/ui/SectionTitle'
import { Text } from '../../shared/ui/Text'

const BAR_AREA_HEIGHT = 96

export default function SpendingTrend() {
  const { data: summary } = useMonthlySummary()
  if (!summary) return null

  const months = monthlySpending(summary, 6)
  const highest = Math.max(...months.map((month) => month.total), 1)

  return (
    <View className="px-5">
      <SectionTitle title={messages.home.spending} />
      {months.length === 0 ? (
        <Text className="text-muted">{messages.home.noSpending}</Text>
      ) : (
        <View className="flex-row items-end gap-1.5">
          {months.map(({ month, total }, index) => {
            const isLatest = index === months.length - 1
            return (
              <View key={month} className="flex-1 items-center">
                <Text className="text-sm text-muted">{formatShortAmount(total)}</Text>
                <View
                  className={`mt-1 w-full ${isLatest ? 'bg-ink' : 'bg-line'}`}
                  style={{ height: Math.max(2, (total / highest) * BAR_AREA_HEIGHT) }}
                />
                <Text className={`mt-1 text-sm ${isLatest ? 'font-bold' : 'text-faint'}`}>
                  {formatShortMonth(month)}
                </Text>
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}
