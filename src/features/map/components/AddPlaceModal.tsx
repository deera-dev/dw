import { Ionicons } from '@expo/vector-icons'
import * as Location from 'expo-location'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { showAlert } from '../../../shared/lib/confirm'
import { describeError } from '../../../shared/lib/describeError'
import { messages } from '../../../shared/messages'
import { colors } from '../../../shared/theme/colors'
import BottomSheetModal from '../../../shared/ui/BottomSheetModal'
import { Text, TextInput } from '../../../shared/ui/Text'
import { PLACE_CATEGORIES, type PlaceCategory } from '../constants'
import { useAddSavedPlace } from '../hooks/useMap'

export default function AddPlaceModal({
  visible,
  onClose,
  userId,
}: {
  visible: boolean
  onClose: () => void
  userId: string
}) {
  const addPlace = useAddSavedPlace()
  const [name, setName] = useState('')
  const [category, setCategory] = useState<PlaceCategory>('resto_cafe')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  function reset() {
    setName('')
    setCategory('resto_cafe')
    setNotes('')
  }

  async function handleSave() {
    if (!name.trim()) {
      showAlert('Cek lagi', 'Isi nama tempatnya dulu.')
      return
    }
    setSaving(true)
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        showAlert(
          'Izin lokasi ditolak',
          'Aktifkan izin lokasi supaya posisi tempat ini bisa disimpan.',
        )
        return
      }
      const loc = await Location.getCurrentPositionAsync({})
      await addPlace.mutateAsync({
        name: name.trim(),
        category,
        notes: notes.trim() || null,
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        created_by: userId,
      })
      reset()
      onClose()
    } catch (e) {
      showAlert(messages.errors.notSaved, describeError(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View className="rounded-t-3xl bg-raised p-5">
        <Text className="mb-4 text-lg font-bold text-ink">Simpan Tempat Baru</Text>

        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="Nama tempat (mis. Kopi Kenangan)"
          value={name}
          onChangeText={setName}
        />

        <Text className="mb-1.5 mt-1 text-xs text-muted">Kategori</Text>
        <View className="mb-2.5 flex-row flex-wrap gap-2">
          {PLACE_CATEGORIES.map((c) => (
            <Pressable
              key={c.value}
              className={`shrink-0 flex-row items-center gap-1.5 rounded-full border px-3 py-2 ${
                category === c.value ? 'border-action bg-action' : 'border-line'
              }`}
              onPress={() => setCategory(c.value)}
            >
              <Ionicons
                name={c.icon}
                size={13}
                color={category === c.value ? colors['on-action'] : colors.faint}
              />
              <Text
                numberOfLines={1}
                className={`text-xs ${category === c.value ? 'text-on-action' : 'text-ink'}`}
              >
                {c.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={{ color: colors.ink }}
          placeholderTextColor={colors.faint}
          className="mb-3 rounded-xl border border-line p-4 text-base text-ink"
          placeholder="Catatan (opsional, mis. menu favorit)"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Text className="mb-3 text-[10px] text-faint">
          Titik lokasi diambil dari posisi HP saat ini — pastikan kamu sedang di/dekat
          tempat ini saat menyimpan.
        </Text>

        <View className="mt-1 flex-row justify-end gap-3">
          <Pressable className="p-3" onPress={onClose}>
            <Text className="font-semibold text-ink">Batal</Text>
          </Pressable>
          <Pressable
            className="items-center rounded-xl bg-action px-5 py-3"
            onPress={handleSave}
            disabled={saving}
          >
            <Text className="font-semibold text-on-action">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  )
}
