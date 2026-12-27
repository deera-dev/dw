import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useAuthStore } from '../../../shared/auth/authStore'
import { showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { messages } from '../../../shared/messages'
import { colors } from '../../../shared/theme/colors'
import BottomSheetModal from '../../../shared/ui/BottomSheetModal'
import { Text, TextInput } from '../../../shared/ui/Text'
import { useAddRecipe, useUpdateRecipe } from '../hooks/useRecipes'
import { useRecipeFormStore } from '../store/recipeFormStore'

export default function AddRecipeModal() {
  const session = useAuthStore((s) => s.session)
  const form = useRecipeFormStore()
  const addRecipe = useAddRecipe()
  const updateRecipe = useUpdateRecipe()
  const [saving, setSaving] = useState(false)
  const isEditing = Boolean(form.editingId)

  async function handleSave() {
    if (!session || !form.name.trim()) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        ingredients: form.ingredients.trim() || null,
        instructions: form.instructions.trim() || null,
      }
      if (form.editingId) {
        await updateRecipe.mutateAsync({ id: form.editingId, patch: payload })
      } else {
        await addRecipe.mutateAsync({ created_by: session.user.id, ...payload })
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
          {isEditing ? 'Edit Resep' : 'Resep Baru'}
        </Text>

        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="Nama resep"
          value={form.name}
          onChangeText={form.setName}
        />
        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="Bahan-bahan (opsional)"
          multiline
          numberOfLines={3}
          value={form.ingredients}
          onChangeText={form.setIngredients}
        />
        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="Cara membuat (opsional)"
          multiline
          numberOfLines={3}
          value={form.instructions}
          onChangeText={form.setInstructions}
        />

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
