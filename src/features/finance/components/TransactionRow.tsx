import { Pressable, View } from 'react-native'
import { usePeople } from '../../../shared/hooks/usePeople'
import { formatNumber } from '../../../shared/lib/format'
import { messages } from '../../../shared/messages'
import { PERSON_FILL } from '../../../shared/theme/personClasses'
import type { Tables } from '../../../shared/types/database'
import { Text } from '../../../shared/ui/Text'
import { useAccounts } from '../hooks/useFinance'
import { useTransactionFormStore } from '../store/transactionFormStore'

export default function TransactionRow({ item }: { item: Tables<'transactions'> }) {
  const { people } = usePeople()
  const { data: accounts = [] } = useAccounts()
  const openEditModal = useTransactionFormStore((s) => s.openEditModal)
  const person = people.find(({ id }) => id === item.recorded_by)
  const account = accounts.find(({ id }) => id === item.account_id)
  const details = [
    person?.name ?? messages.money.someone,
    account?.name,
    item.description,
  ].filter(Boolean)
  const amount = `${item.type === 'pemasukan' ? '+' : ''}${formatNumber(item.amount)}`

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[item.category, amount, ...details].join(', ')}
      onPress={() => openEditModal(item)}
      className="min-h-[60px] flex-row items-center gap-3.5 px-5 py-2.5 active:bg-raised"
    >
      <View
        className={`h-10 w-2 rounded ${person ? PERSON_FILL[person.key] : 'bg-line'}`}
      />
      <View className="flex-1">
        <Text className="font-bold">{item.category}</Text>
        <Text numberOfLines={2} className="text-sm text-faint">
          {details.join(' · ')}
        </Text>
      </View>
      <Text className="font-bold">{amount}</Text>
    </Pressable>
  )
}
