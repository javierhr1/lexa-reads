import { usePreventRemove } from '@react-navigation/native'
import { useRouter } from 'expo-router'
import { ChevronLeft, Lock } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  type TextInput,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomSheet } from '~/components/ui/BottomSheet'
import { Button } from '~/components/ui/Button'
import { AuthErrorBanner } from '~/features/auth/components/AuthErrorBanner'
import { AuthField } from '~/features/auth/components/AuthField'
import { PasswordRequirements } from '~/features/auth/components/PasswordRequirements'
import {
  hasPasswordNumber,
  passwordMinLength
} from '~/features/auth/utils/validation'
import { useAuthStore } from '~/stores/auth.store'
import { useColors } from '~/theme/colors'
import { authTypography } from '~/theme/typography'
import { useChangePassword } from '../hooks/useChangePassword'

// Resalta en itálica editorial la última palabra del título cuando tiene varias palabras.
function renderEditorialTitle(title: string) {
  const splitAt = title.lastIndexOf(' ')
  if (splitAt <= 0) return title
  return (
    <>
      {title.slice(0, splitAt + 1)}
      <Text className="font-display-it text-accent-text">
        {title.slice(splitAt + 1)}
      </Text>
    </>
  )
}

// Permite cambiar la contraseña autenticada con validación compartida y confirmación tras respuesta del servidor.
export default function ChangePasswordScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const c = useColors()
  const { t } = useTranslation()
  const mutation = useChangePassword()
  const hasSession = useAuthStore((state) => Boolean(state.session))
  const saving = useRef(false)
  const newPasswordRef = useRef<TextInput>(null)
  const confirmPasswordRef = useRef<TextInput>(null)
  const [saved, setSaved] = useState(false)
  const [submitCount, setSubmitCount] = useState(0)

  // Bloquea gestos y salidas durante el guardado, sin impedir retirar la pantalla si termina la sesión.
  usePreventRemove(mutation.isPending && !saved && hasSession, () => {
    // La acción de salida se descarta: el resultado debe confirmarse en esta misma pantalla.
  })

  const [current, setCurrent] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirm, setConfirm] = useState('')

  const mismatch = confirm.length > 0 && newPw !== confirm
  const allMet =
    current.length >= 1 &&
    newPw.length >= passwordMinLength &&
    hasPasswordNumber(newPw) &&
    newPw === confirm

  // No reintenta automáticamente un cambio de credenciales ni borra el formulario si falla.
  function save() {
    if (!allMet || mutation.isPending || saving.current) return
    saving.current = true
    setSubmitCount((count) => count + 1)
    mutation.mutate(
      { currentPassword: current, password: newPw },
      {
        onSuccess: () => {
          setCurrent('')
          setNewPw('')
          setConfirm('')
          setSaved(true)
        },
        onSettled: () => {
          saving.current = false
        }
      }
    )
  }

  // Proporciona un retorno válido también cuando la pantalla se abrió por enlace directo.
  function close() {
    if (saving.current || mutation.isPending) return
    if (router.canGoBack()) router.back()
    else router.replace('/settings')
  }

  // La confirmación vuelve al destino que anuncia su botón, independientemente del historial.
  function finish() {
    router.replace('/settings')
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-bg"
      style={{ paddingTop: insets.top }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="border-b border-border-subtle bg-bg">
        <View className="w-full max-w-[520px] self-center flex-row items-center gap-2 px-4 py-2.5">
          <Pressable
            onPress={close}
            disabled={mutation.isPending}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            accessibilityState={{ disabled: mutation.isPending }}
            className="h-11 w-11 -ml-1.5 items-center justify-center rounded-md hover:bg-sr active:bg-sr disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft
              size={22}
              color={c.text}
              strokeWidth={1.7}
              aria-hidden={true}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 24) + 32
        }}
      >
        <View className="w-full max-w-[520px] self-center px-5 pt-7 gap-5">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="text-text"
              style={authTypography.title}
            >
              {renderEditorialTitle(t('changePassword.title'))}
            </Text>
            <Text className="font-auth-body text-auth-sub text-t2">
              {t('changePassword.intro')}
            </Text>
          </View>

          <AuthErrorBanner
            message={
              mutation.isError ? t('changePasswordResult.errorHint') : undefined
            }
            occurrence={submitCount}
          />

          <View className="gap-4">
            <AuthField
              label={t('changePassword.current')}
              icon={Lock}
              isPassword
              value={current}
              onChangeText={setCurrent}
              editable={!mutation.isPending}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => newPasswordRef.current?.focus()}
            />

            <View className="h-px bg-border-subtle my-1" />

            <AuthField
              ref={newPasswordRef}
              label={t('changePassword.new')}
              icon={Lock}
              isPassword
              value={newPw}
              onChangeText={setNewPw}
              editable={!mutation.isPending}
              placeholder={t('auth.directionA.minPlaceholder')}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
            />

            <AuthField
              ref={confirmPasswordRef}
              label={t('changePassword.confirm')}
              icon={Lock}
              isPassword
              value={confirm}
              onChangeText={setConfirm}
              editable={!mutation.isPending}
              error={
                mismatch ? t('auth.directionA.passwordMismatch') : undefined
              }
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={save}
            />

            <PasswordRequirements password={newPw} confirmation={confirm} />
          </View>

          <View className="pt-2">
            <Button
              label={t('changePassword.save')}
              onPress={save}
              disabled={!allMet}
              loading={mutation.isPending}
            />
          </View>
        </View>
      </ScrollView>

      {saved && (
        <BottomSheet title={t('changePasswordResult.success')} onClose={finish}>
          <Button label={t('changePasswordResult.return')} onPress={finish} />
        </BottomSheet>
      )}
    </KeyboardAvoidingView>
  )
}
