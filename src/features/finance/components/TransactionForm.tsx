import { View } from 'react-native'
import { confirmAction, showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { formatNumber, formatRupiah } from '../../../shared/lib/format'
import { messages } from '../../../shared/messages'
import Button from '../../../shared/ui/Button'
import Choices from '../../../shared/ui/Choices'
import Field from '../../../shared/ui/Field'
import Sheet from '../../../shared/ui/Sheet'
import { Text } from '../../../shared/ui/Text'
import { useDeleteTransaction } from '../hooks/useFinance'
import { useTransactionForm } from '../hooks/useTransactionForm'
import { frequentCategories } from '../lib/transactionList'
import CategoryField from './CategoryField'

const TYPES = [
  { value: 'pengeluaran', label: messages.money.expense },
  { value: 'pemasukan', label: messages.money.income },
] as const

export default function TransactionForm({ onAddAccount }: { onAddAccount: () => void }) {
  const { form, accounts, transactions, accountId, problem, justSaved, ...actions } =
    useTransactionForm()
  const deleteTransaction = useDeleteTransaction()
  const { editingId } = form
  const amount = Number(form.amount)

  function handleDelete(id: string) {
    confirmAction({
      title: messages.money.deleteTransaction,
      message: `${form.category}, ${formatRupiah(amount)}`,
      onConfirm: () =>
        deleteTransaction.mutate(id, {
          onSuccess: form.finish,
          onError: (error) => showAlert(messages.errors.notRemoved, describeError(error)),
        }),
    })
  }

  return (
    <Sheet
      title={editingId ? messages.money.editTransaction : messages.money.newTransaction}
      visible={form.modalVisible}
      onClose={actions.close}
    >
      <Choices
        label={messages.money.kind}
        options={[...TYPES]}
        value={form.type}
        onChange={(type) => form.change({ type })}
      />
      <Field
        label={messages.money.amount}
        keyboardType="number-pad"
        autoFocus={!editingId}
        value={form.amount ? formatNumber(amount) : ''}
        onChangeText={(text) => form.change({ amount: text.replace(/\D/g, '') })}
      />
      <CategoryField
        value={form.category}
        suggestions={frequentCategories(transactions, form.type, 6)}
        onChange={(category) => form.change({ category })}
      />
      {accounts.length > 0 ? (
        <Choices
          label={messages.money.account}
          options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
          value={accountId}
          onChange={(id) => form.change({ accountId: id })}
        />
      ) : (
        <View className="mb-4">
          <Text className="mb-2">{messages.money.accountFirst}</Text>
          <Button
            label={messages.actions.addAccount}
            onPress={() => {
              actions.close()
              onAddAccount()
            }}
          />
        </View>
      )}
      <Field
        label={messages.money.note}
        value={form.description}
        onChangeText={(description) => form.change({ description })}
      />

      {problem || justSaved ? (
        <Text
          accessibilityRole="alert"
          className={`mb-3 ${problem ? 'text-danger' : 'text-ink'}`}
        >
          {problem ?? messages.actions.saved}
        </Text>
      ) : null}
      <Button
        label={messages.actions.save}
        busy={actions.isSaving}
        disabled={accounts.length === 0}
        onPress={() => actions.save({ addAnother: false })}
      />
      {editingId ? (
        <Button
          quiet
          label={messages.actions.remove}
          onPress={() => handleDelete(editingId)}
        />
      ) : (
        <Button
          quiet
          label={messages.actions.saveAndAddAnother}
          disabled={actions.isSaving || accounts.length === 0}
          onPress={() => actions.save({ addAnother: true })}
        />
      )}
      <Button quiet label={messages.actions.cancel} onPress={actions.close} />
    </Sheet>
  )
}
