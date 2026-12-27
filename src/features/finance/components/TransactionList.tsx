import { SectionList } from 'react-native'
import { formatDay } from '../../../shared/lib/format'
import { toDateKey } from '../../../shared/lib/localDate'
import { messages } from '../../../shared/messages'
import { Text } from '../../../shared/ui/Text'
import { useTransactions } from '../hooks/useFinance'
import { groupByDay } from '../lib/transactionList'
import MonthOverview from './MonthOverview'
import TransactionRow from './TransactionRow'

export default function TransactionList() {
  const { data, isError, isRefetching, refetch } = useTransactions()
  const today = toDateKey(new Date())

  return (
    <SectionList
      sections={groupByDay(data ?? [])}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      refreshing={isRefetching}
      onRefresh={refetch}
      ListHeaderComponent={<MonthOverview />}
      renderSectionHeader={({ section }) => (
        <Text accessibilityRole="header" className="px-5 pb-1 pt-5 font-bold text-muted">
          {formatDay(section.date, today)}
        </Text>
      )}
      renderItem={({ item }) => <TransactionRow item={item} />}
      ListEmptyComponent={
        isError || data ? (
          <Text className="px-5 py-6 text-muted">
            {isError ? messages.errors.notLoaded : messages.money.noTransactions}
          </Text>
        ) : null
      }
    />
  )
}
