import DateTimePicker from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Platform, Pressable, Text, TextInput, View } from 'react-native'
import { toDateKey } from '../lib/localDate'

type DatePickerFieldProps = {
  value: string
  onChange: (isoDate: string) => void
  placeholder?: string
  className?: string
}

function formatDateID(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default function DatePickerField({
  value,
  onChange,
  placeholder = 'Pilih tanggal',
  className = '',
}: DatePickerFieldProps) {
  const [show, setShow] = useState(false)
  const dateValue = value ? new Date(`${value}T00:00:00`) : new Date()

  if (Platform.OS === 'web') {
    return (
      <TextInput
        style={{ color: '#EDEDED' }}
        placeholderTextColor="#8A8D94"
        className={`rounded-xl border border-border p-3 text-sm ${className}`}
        placeholder={`${placeholder} (YYYY-MM-DD)`}
        value={value}
        onChangeText={onChange}
      />
    )
  }

  return (
    <View>
      <Pressable
        className={`flex-row items-center justify-between rounded-xl border border-border p-3 ${className}`}
        onPress={() => setShow(true)}
      >
        <Text className={`text-sm ${value ? 'text-ink' : 'text-subtle'}`}>
          {value ? formatDateID(value) : placeholder}
        </Text>
      </Pressable>
      {show && (
        <DateTimePicker
          value={dateValue}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          themeVariant="dark"
          onChange={(event, selected) => {
            setShow(false)
            if (event.type === 'set' && selected) onChange(toDateKey(selected))
          }}
        />
      )}
    </View>
  )
}
