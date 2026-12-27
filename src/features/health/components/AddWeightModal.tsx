import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useAuthStore } from '../../../shared/auth/authStore'
import { showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { messages } from '../../../shared/messages'
import { colors } from '../../../shared/theme/colors'
import BottomSheetModal from '../../../shared/ui/BottomSheetModal'
import { Text, TextInput } from '../../../shared/ui/Text'
import { useAddWeightLog, useUpdateHeight, useUpdateWeightLog } from '../hooks/useHealth'
import { useWeightFormStore } from '../store/weightFormStore'

export default function AddWeightModal() {
  const session = useAuthStore((s) => s.session)
  const form = useWeightFormStore()
  const addWeight = useAddWeightLog(session?.user.id)
  const updateWeight = useUpdateWeightLog(session?.user.id)
  const updateHeight = useUpdateHeight(session?.user.id)
  const [saving, setSaving] = useState(false)
  const isEditing = Boolean(form.editingId)

  async function handleSave() {
    const weightValue = Number(form.weight.replace(',', '.'))
    if (!weightValue || weightValue <= 0) {
      showAlert('Cek lagi', 'Isi berat badan (kg) dengan angka yang benar.')
      return
    }
    const heightValue = form.height.trim() ? Number(form.height.replace(',', '.')) : null
    if (form.height.trim() && (!heightValue || heightValue <= 0)) {
      showAlert(
        'Cek lagi',
        'Isi tinggi badan (cm) dengan angka yang benar, atau kosongkan.',
      )
      return
    }
    setSaving(true)
    try {
      if (form.editingId) {
        await updateWeight.mutateAsync({
          id: form.editingId,
          patch: { weight_kg: weightValue },
        })
      } else {
        await addWeight.mutateAsync(weightValue)
      }
      if (heightValue) {
        await updateHeight.mutateAsync(heightValue)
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
          {isEditing ? 'Edit Berat & Tinggi' : 'Catat Berat & Tinggi'}
        </Text>

        <Text className="mb-1 text-xs text-muted">Berat badan (kg)</Text>
        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="mis. 68.5"
          keyboardType="decimal-pad"
          value={form.weight}
          onChangeText={form.setWeight}
          autoFocus
        />

        <Text className="mb-1 text-xs text-muted">Tinggi badan (cm)</Text>
        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-1 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="mis. 165"
          keyboardType="decimal-pad"
          value={form.height}
          onChangeText={form.setHeight}
        />
        <Text className="mb-3 text-[11px] text-faint">
          Kosongkan kalau tinggi tidak berubah dari sebelumnya.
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
