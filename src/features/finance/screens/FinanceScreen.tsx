import { useState } from 'react'
import { View } from 'react-native'
import { messages } from '../../../shared/messages'
import Button from '../../../shared/ui/Button'
import FadeIn from '../../../shared/ui/FadeIn'
import ScreenTitle from '../../../shared/ui/ScreenTitle'
import SegmentedTabs from '../../../shared/ui/SegmentedTabs'
import AccountForm from '../components/AccountForm'
import AccountsSection from '../components/AccountsSection'
import MonthlySummary from '../components/MonthlySummary'
import TransactionForm from '../components/TransactionForm'
import TransactionList from '../components/TransactionList'
import { useAccountFormStore } from '../store/accountFormStore'
import { useTransactionFormStore } from '../store/transactionFormStore'

const SECTIONS = {
  transactions: TransactionList,
  summary: MonthlySummary,
  accounts: AccountsSection,
}

type Section = keyof typeof SECTIONS

const OPTIONS = Object.entries(messages.money.tabs).map(([value, label]) => ({
  value,
  label,
}))

export default function FinanceScreen() {
  const [section, setSection] = useState<Section>('transactions')
  const addTransaction = useTransactionFormStore((s) => s.openModal)
  const addAccount = useAccountFormStore((s) => s.openModal)
  const Content = SECTIONS[section]
  const onAccounts = section === 'accounts'

  return (
    <View className="flex-1 bg-surface">
      <ScreenTitle title={messages.tabs.money} />
      <SegmentedTabs
        value={section}
        onChange={(value) => setSection(value as Section)}
        options={OPTIONS}
      />
      <FadeIn key={section}>
        <Content />
      </FadeIn>
      <Button
        className="mx-5 my-3"
        label={onAccounts ? messages.actions.addAccount : messages.actions.addExpense}
        onPress={onAccounts ? addAccount : addTransaction}
      />
      <TransactionForm
        onAddAccount={() => {
          setSection('accounts')
          addAccount()
        }}
      />
      <AccountForm />
    </View>
  )
}
