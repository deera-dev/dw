import { View } from 'react-native'
import { usePeople } from '../../../shared/hooks/usePeople'
import { formatRupiah } from '../../../shared/lib/format'
import { messages } from '../../../shared/messages'
import { PERSON_FILL } from '../../../shared/theme/personClasses'
import DetailRow from '../../../shared/ui/DetailRow'
import Figure from '../../../shared/ui/Figure'
import { Text } from '../../../shared/ui/Text'
import { useAllTransactions, useFinanceOverview } from '../hooks/useFinance'
import { spentThisMonthBy } from '../lib/transactionList'

export default function MonthOverview() {
  const { people } = usePeople()
  const { data: transactions = [] } = useAllTransactions()
  const { isLoading, expenseThisMonth, leftThisMonth, totalBalance } =
    useFinanceOverview()
  const now = new Date()
  const shares = people.map((person) => ({
    person,
    spent: spentThisMonthBy(transactions, person.id, now),
  }))
  const hasSpending = shares.some(({ spent }) => spent > 0)

  return (
    <View className="pb-2 pt-5">
      <View className="px-5">
        <Figure
          label={messages.money.spentThisMonth}
          value={isLoading ? null : formatRupiah(expenseThisMonth)}
        />
      </View>

      <View className="mt-3 flex-row justify-between px-5">
        {shares.map(({ person, spent }, index) => (
          <View key={person.id} className={index === 0 ? '' : 'items-end'}>
            <Text className="text-muted">{person.name}</Text>
            <Text className="font-bold">{formatRupiah(spent)}</Text>
          </View>
        ))}
      </View>
      <View className="mt-2 h-10 flex-row bg-raised">
        {hasSpending
          ? shares.map(({ person, spent }) => (
              <View
                key={person.id}
                className={PERSON_FILL[person.key]}
                style={{ flex: spent }}
              />
            ))
          : null}
      </View>

      <View className="mt-3 px-5">
        <DetailRow
          label={messages.money.leftThisMonth}
          value={isLoading ? '' : formatRupiah(leftThisMonth)}
        />
        <DetailRow
          label={messages.money.allAccounts}
          value={isLoading ? '' : formatRupiah(totalBalance)}
        />
      </View>
    </View>
  )
}
