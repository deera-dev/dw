import { useState } from 'react'
import { FlatList, View } from 'react-native'
import { messages } from '../../../shared/messages'
import Button from '../../../shared/ui/Button'
import EmptyState from '../../../shared/ui/EmptyState'
import FadeIn from '../../../shared/ui/FadeIn'
import ScreenTitle from '../../../shared/ui/ScreenTitle'
import SegmentedTabs from '../../../shared/ui/SegmentedTabs'
import AccountsSection from '../components/AccountsSection'
import AddTransactionModal from '../components/AddTransactionModal'
import BudgetSummaryCard from '../components/BudgetSummaryCard'
import MonthlySummary from '../components/MonthlySummary'
import TransactionRow from '../components/TransactionRow'
import { useTransactions } from '../hooks/useFinance'
import { useTransactionFormStore } from '../store/transactionFormStore'

type Tab = 'transaksi' | 'ringkasan' | 'akun'

export default function FinanceScreen() {
  const { data: transactions = [] } = useTransactions()
  const openModal = useTransactionFormStore((s) => s.openModal)
  const [tab, setTab] = useState<Tab>('transaksi')

  return (
    <View className="flex-1 bg-surface">
      <ScreenTitle title={messages.tabs.money} />

      <SegmentedTabs
        value={tab}
        onChange={(v) => setTab(v as Tab)}
        options={[
          { value: 'transaksi', label: 'Transaksi' },
          { value: 'ringkasan', label: 'Ringkasan' },
          { value: 'akun', label: 'Akun' },
        ]}
      />

      <FadeIn key={tab}>
        {tab === 'transaksi' ? (
          <FlatList
            data={transactions}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 16 }}
            ListHeaderComponent={<BudgetSummaryCard />}
            renderItem={({ item }) => <TransactionRow item={item} />}
            ListEmptyComponent={<EmptyState text="Belum ada transaksi." />}
          />
        ) : tab === 'ringkasan' ? (
          <MonthlySummary />
        ) : (
          <AccountsSection />
        )}
      </FadeIn>

      {tab !== 'akun' && (
        <Button
          className="mx-5 my-3"
          label={messages.actions.addExpense}
          onPress={openModal}
        />
      )}

      <AddTransactionModal />
    </View>
  )
}
