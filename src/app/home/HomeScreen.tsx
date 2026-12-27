import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { RefreshControl, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  useCurrentBalance,
  useCurrentMonthExpense,
} from '../../features/finance/hooks/useFinance'
import { usePeople } from '../../shared/hooks/usePeople'
import { formatRupiah } from '../../shared/lib/format'
import { messages } from '../../shared/messages'
import { colors } from '../../shared/theme/colors'
import Figure from '../../shared/ui/Figure'
import { Text } from '../../shared/ui/Text'
import SpendingTrend from './SpendingTrend'
import TodayList from './TodayList'
import WaterPanel from './WaterPanel'
import WeightTrend from './WeightTrend'

export default function HomeScreen() {
  const queryClient = useQueryClient()
  const insets = useSafeAreaInsets()
  const [refreshing, setRefreshing] = useState(false)
  const { people } = usePeople()
  const balance = useCurrentBalance()
  const expense = useCurrentMonthExpense()
  const spent = expense.data?.total_pengeluaran_bulan_ini ?? 0

  async function refresh() {
    setRefreshing(true)
    await queryClient.refetchQueries({ type: 'active' })
    setRefreshing(false)
  }

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 32 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.ink}
          colors={[colors.surface]}
        />
      }
    >
      <View className="px-5 pb-5">
        <Figure
          label={messages.home.balance}
          value={balance.data ? formatRupiah(balance.data.balance ?? 0) : null}
        />
        <Text>
          {messages.home.spentThisMonth}{' '}
          <Text className="font-bold">{expense.data ? formatRupiah(spent) : ''}</Text>
        </Text>
        {balance.isError || expense.isError ? (
          <Text accessibilityRole="alert" className="mt-2 text-danger">
            {messages.errors.notLoaded}
          </Text>
        ) : null}
      </View>

      <View className="flex-row">
        {people.map((person) => (
          <WaterPanel key={person.id} person={person} />
        ))}
      </View>

      <TodayList />
      <SpendingTrend />
      <WeightTrend />
    </ScrollView>
  )
}
