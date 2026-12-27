import { useState } from 'react'
import { useAuthStore } from '../../../shared/auth/authStore'
import { confirmAction, showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { messages } from '../../../shared/messages'
import Button from '../../../shared/ui/Button'
import Choices from '../../../shared/ui/Choices'
import Field from '../../../shared/ui/Field'
import Sheet from '../../../shared/ui/Sheet'
import { Text } from '../../../shared/ui/Text'
import { countTransactionsForAccount } from '../api'
import { useAddAccount, useDeleteAccount, useUpdateAccount } from '../hooks/useFinance'
import { ACCOUNT_TYPE_OPTIONS } from '../lib/accountBalance'
import { useAccountFormStore } from '../store/accountFormStore'

const TYPES = ACCOUNT_TYPE_OPTIONS.map((value) => ({
  value,
  label: messages.money.accountTypes[value],
}))

export default function AccountForm() {
  const userId = useAuthStore((s) => s.session?.user.id)
  const form = useAccountFormStore()
  const addAccount = useAddAccount()
  const updateAccount = useUpdateAccount()
  const deleteAccount = useDeleteAccount()
  const [problem, setProblem] = useState<string | null>(null)
  const { editingId } = form

  async function handleSave() {
    if (!userId) return
    if (!form.name.trim()) return setProblem(messages.money.accountNameMissing)
    setProblem(null)
    const values = {
      name: form.name.trim(),
      type: form.type,
      initial_balance: Number(form.initialBalance.replace(/[^0-9-]/g, '')) || 0,
    }
    try {
      if (editingId) await updateAccount.mutateAsync({ id: editingId, patch: values })
      else await addAccount.mutateAsync({ created_by: userId, owner_id: null, ...values })
      form.finish()
    } catch (error) {
      showAlert(messages.errors.notSaved, describeError(error))
    }
  }

  async function handleDelete(id: string) {
    try {
      const count = await countTransactionsForAccount(id)
      if (count > 0) {
        showAlert(messages.money.accountInUse, messages.money.accountInUseReason(count))
        return
      }
      confirmAction({
        title: messages.money.deleteAccount,
        message: form.name,
        onConfirm: () =>
          deleteAccount.mutate(id, {
            onSuccess: form.finish,
            onError: (error) =>
              showAlert(messages.errors.notRemoved, describeError(error)),
          }),
      })
    } catch (error) {
      showAlert(messages.errors.notRemoved, describeError(error))
    }
  }

  function close() {
    setProblem(null)
    form.closeModal()
  }

  return (
    <Sheet
      title={editingId ? messages.money.editAccount : messages.money.newAccount}
      visible={form.modalVisible}
      onClose={close}
    >
      <Field
        label={messages.money.accountName}
        value={form.name}
        onChangeText={(name) => form.change({ name })}
      />
      <Choices
        label={messages.money.accountKind}
        options={TYPES}
        value={form.type}
        onChange={(type) => form.change({ type })}
      />
      <Field
        label={messages.money.openingBalance}
        keyboardType="numbers-and-punctuation"
        value={form.initialBalance}
        onChangeText={(initialBalance) => form.change({ initialBalance })}
      />
      {problem ? (
        <Text accessibilityRole="alert" className="mb-3 text-danger">
          {problem}
        </Text>
      ) : null}
      <Button
        label={messages.actions.save}
        busy={addAccount.isPending || updateAccount.isPending}
        onPress={handleSave}
      />
      {editingId ? (
        <Button
          quiet
          label={messages.actions.remove}
          onPress={() => handleDelete(editingId)}
        />
      ) : null}
      <Button quiet label={messages.actions.cancel} onPress={close} />
    </Sheet>
  )
}
