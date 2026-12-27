import { FlatList, Pressable, View } from 'react-native'
import { formatRupiah } from '../../../shared/lib/format'
import { messages } from '../../../shared/messages'
import type { Tables } from '../../../shared/types/database'
import Figure from '../../../shared/ui/Figure'
import { Text } from '../../../shared/ui/Text'
import { useAccounts, useAllTransactions } from '../hooks/useFinance'
import {
  type AccountType,
  computeAccountBalance,
  computeTotalWealth,
} from '../lib/accountBalance'
import { useAccountFormStore } from '../store/accountFormStore'

function AccountRow({
  account,
  balance,
}: {
  account: Tables<'accounts'>
  balance: number
}) {
  const openEditModal = useAccountFormStore((s) => s.openEditModal)
  const type = messages.money.accountTypes[account.type as AccountType]

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${account.name}, ${type}, ${formatRupiah(balance)}`}
      onPress={() => openEditModal(account)}
      className="min-h-[60px] flex-row items-center gap-4 border-b border-line px-5 py-2.5 active:bg-raised"
    >
      <View className="flex-1">
        <Text className="font-bold">{account.name}</Text>
        <Text className="text-sm text-faint">{type}</Text>
      </View>
      <Text className="font-bold">{formatRupiah(balance)}</Text>
    </Pressable>
  )
}

export default function AccountsSection() {
  const { data: accounts, isError } = useAccounts()
  const { data: transactions } = useAllTransactions()

  if (isError) {
    return <Text className="px-5 py-6 text-muted">{messages.errors.notLoaded}</Text>
  }
  if (!accounts || !transactions) return null

  return (
    <FlatList
      data={accounts}
      keyExtractor={(account) => account.id}
      ListHeaderComponent={
        accounts.length > 0 ? (
          <View className="px-5 pb-3 pt-5">
            <Figure
              label={messages.money.allAccounts}
              value={formatRupiah(computeTotalWealth(accounts, transactions))}
            />
          </View>
        ) : null
      }
      renderItem={({ item }) => (
        <AccountRow account={item} balance={computeAccountBalance(item, transactions)} />
      )}
      ListEmptyComponent={
        <Text className="px-5 py-6 text-muted">{messages.money.noAccounts}</Text>
      }
    />
  )
}
