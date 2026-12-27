import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
} from 'react-native'
import { usernameToEmail } from '../../../shared/lib/auth'
import {
  clearRememberedName,
  loadRememberedName,
  removeStoredPassword,
  saveRememberedName,
} from '../../../shared/lib/rememberedName'
import { messages } from '../../../shared/messages'
import { BRAND_ACCENT } from '../../../shared/theme/theme'
import { useAuthStore } from '../store/authStore'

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
      const latestError = useAuthStore.getState().error
      if (!latestError) {
        if (rememberMe) {
          await saveRememberedName(username.trim())
        } else {
          await clearRememberedName()
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        className="bg-card"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 24,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-title text-center text-3xl font-bold text-ink">DW</Text>
        <Text className="mb-8 text-center text-sm text-muted">Denny & Wulan</Text>

        <TextInput
          style={{ color: '#EDEDED' }}
          placeholderTextColor="#8A8D94"
          className="mb-3 rounded-xl border border-border p-4 text-base text-ink"
          placeholder={messages.login.name}
          autoCapitalize="none"
          autoCorrect={false}
          value={username}
          onChangeText={setUsername}
        />
        <TextInput
          style={{ color: '#EDEDED' }}
          placeholderTextColor="#8A8D94"
          className="mb-3 rounded-xl border border-border p-4 text-base text-ink"
          placeholder={messages.login.password}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Pressable
          className="mb-3 flex-row items-center gap-2"
          onPress={() => setRememberMe((v) => !v)}
          hitSlop={8}
        >
          <Ionicons
            name={rememberMe ? 'checkbox' : 'square-outline'}
            size={18}
            color={rememberMe ? BRAND_ACCENT : '#8A8D94'}
          />
          <Text className="text-sm text-ink">{messages.login.rememberMe}</Text>
        </Pressable>

        {error && <Text className="mb-3 text-center text-danger">{error}</Text>}

        <Pressable
          className="mt-2 items-center rounded-xl p-4"
          style={{ backgroundColor: BRAND_ACCENT, opacity: submitting ? 0.85 : 1 }}
          onPress={handleLogin}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-base font-semibold text-white">
              {messages.login.submit}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
