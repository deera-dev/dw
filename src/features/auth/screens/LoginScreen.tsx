import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useAuthStore } from '../../../shared/auth/authStore'
import { usernameToEmail } from '../../../shared/lib/auth'
import {
  clearRememberedName,
  loadRememberedName,
  removeStoredPassword,
  saveRememberedName,
} from '../../../shared/lib/rememberedName'
import { messages } from '../../../shared/messages'
import { colors } from '../../../shared/theme/colors'
import Button from '../../../shared/ui/Button'
import Field from '../../../shared/ui/Field'
import { Text } from '../../../shared/ui/Text'

export default function LoginScreen() {
  const { signIn, error } = useAuthStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  useEffect(() => {
    removeStoredPassword()
      .then(loadRememberedName)
      .then((name) => {
        if (name) setUsername(name)
      })
      .catch(() => {})
  }, [])

  async function handleLogin() {
    if (!username.trim() || submitting) return
    setSubmitting(true)
    try {
      await signIn(usernameToEmail(username), password)
      if (useAuthStore.getState().error) return
      if (rememberMe) await saveRememberedName(username.trim())
      else await clearRememberedName()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ScrollView
      className="bg-surface"
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="h-[200px] flex-row">
        <View className="flex-1 justify-end bg-denny p-5">
          <Text className="font-heavy text-title text-ink">{messages.people.denny}</Text>
        </View>
        <View className="flex-1 justify-end bg-wulan p-5">
          <Text className="font-heavy text-title text-ink">{messages.people.wulan}</Text>
        </View>
      </View>

      <View className="px-5 py-6">
        <Field
          label={messages.login.name}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          value={username}
          onChangeText={setUsername}
        />
        <Field
          label={messages.login.password}
          secureTextEntry
          autoComplete="current-password"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={handleLogin}
        />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: rememberMe }}
          className="mb-4 min-h-[44px] flex-row items-center gap-3"
          onPress={() => setRememberMe((value) => !value)}
        >
          <Ionicons
            name={rememberMe ? 'checkbox' : 'square-outline'}
            size={22}
            color={rememberMe ? colors.ink : colors.faint}
          />
          <Text>{messages.login.rememberMe}</Text>
        </Pressable>

        {error ? (
          <Text accessibilityRole="alert" className="mb-4 text-danger">
            {error}
          </Text>
        ) : null}

        <Button label={messages.login.submit} onPress={handleLogin} busy={submitting} />
      </View>
    </ScrollView>
  )
}
