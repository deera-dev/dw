import { Alert, Platform } from 'react-native'

export function showAlert(title: string, message?: string) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title)
    return
  }
  Alert.alert(title, message)
}

export function confirmAction(params: {
  title: string
  message?: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void
}) {
  const { title, message, confirmLabel = 'Hapus', destructive = true, onConfirm } = params

  if (Platform.OS === 'web') {
    const ok = window.confirm(message ? `${title}\n\n${message}` : title)
    if (ok) onConfirm()
    return
  }

  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    {
      text: confirmLabel,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ])
}
