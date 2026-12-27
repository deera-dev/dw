import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useAuthStore } from '../../../shared/auth/authStore'
import { showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { messages } from '../../../shared/messages'
import { colors } from '../../../shared/theme/colors'
import BottomSheetModal from '../../../shared/ui/BottomSheetModal'
import { Text, TextInput } from '../../../shared/ui/Text'
import { useAddAccount, useUpdateAccount } from '../hooks/useFinance'
import { ACCOUNT_TYPE_LABEL, ACCOUNT_TYPE_OPTIONS } from '../lib/accountBalance'
import { useAccountFormStore } from '../store/accountFormStore'

export default function AddAccountModal() {
  const session = useAuthStore((s) => s.session)
  const form = useAccountFormStore()
  const addAccount = useAddAccount()
  const updateAccount = useUpdateAccount()
  const [saving, setSaving] = useState(false)
  const isEditing = Boolean(form.editingId)

  async function handleSave() {
    if (!session || !form.name.trim()) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        initial_balance: Number(form.initialBalance.replace(/[^0-9-]/g, '')) || 0,
      }
      if (form.editingId) {
        await updateAccount.mutateAsync({ id: form.editingId, patch: payload })
      } else {
        await addAccount.mutateAsync({
          created_by: session.user.id,
          owner_id: null,
          ...payload,
        })
      }
      form.reset()
      form.closeModal()
    } catch (e) {
      showAlert(messages.errors.notSaved, describeError(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheetModal visible={form.modalVisible} onClose={form.closeModal}>
      <View className="rounded-t-3xl bg-raised p-5">
        <Text className="mb-4 text-lg font-bold text-ink">
          {isEditing ? 'Edit Akun' : 'Akun Baru'}
        </Text>

        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="Nama akun (misal: BCA, Tabungan Rumah)"
          value={form.name}
          onChangeText={form.setName}
        />

        <Text className="mb-1.5 mt-1 text-xs text-muted">Jenis Akun</Text>
        <View className="mb-3 flex-row flex-wrap gap-2">
          {ACCOUNT_TYPE_OPTIONS.map((t) => (
            <Pressable
              key={t}
              className={`shrink-0 rounded-full border px-3 py-2 ${
                form.type === t ? 'border-action bg-action' : 'border-line'
              }`}
              onPress={() => form.setType(t)}
            >
              <Text
                numberOfLines={1}
                className={`text-xs ${form.type === t ? 'text-on-action' : 'text-ink'}`}
              >
                {ACCOUNT_TYPE_LABEL[t]}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="Saldo awal (Rp, opsional)"
          keyboardType="numeric"
          value={form.initialBalance}
          onChangeText={form.setInitialBalance}
        />
        <Text className="mb-2 text-[11px] text-faint">
          Saldo saat ini otomatis dihitung dari saldo awal + transaksi yang tercatat di
          akun ini.
        </Text>

        <View className="mt-2 flex-row justify-end gap-3">
          <Pressable className="p-3" onPress={form.closeModal}>
            <Text className="font-semibold text-ink">Batal</Text>
          </Pressable>
          <Pressable
            className="rounded-xl bg-action px-5 py-3"
            onPress={handleSave}
            disabled={saving}
          >
            <Text className="font-semibold text-on-action">
              {saving ? 'Menyimpan...' : isEditing ? 'Update' : 'Simpan'}
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  )
}
