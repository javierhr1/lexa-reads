import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'expo-router'
import { Lock } from 'lucide-react-native'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { useUpdatePassword } from '~/features/auth/hooks/useResetPassword'
import { AuthField, PrimaryButton } from '~/features/auth/components'
import { AuthErrorBanner } from '~/features/auth/components/AuthErrorBanner'
import { AuthPage } from '~/features/auth/components/auth-page'
import { PasswordRequirements } from '~/features/auth/components/PasswordRequirements'
import { StatusEmblem } from '~/features/auth/components/StatusEmblem'
import { authPassword } from '~/features/auth/utils/validation'
import { useAuthStore } from '~/stores/auth.store'

const newPasswordSchema = z
  .object({ password: authPassword, confirmation: z.string() })
  .refine(
    ({ password, confirmation }) =>
      confirmation !== '' && password === confirmation,
    {
      path: ['confirmation'],
      message: 'Las contraseñas deben coincidir.'
    }
  )

// Permite cambiar la contraseña durante la sesión de recuperación o reintentar su cierre.
export default function NewPasswordScreen() {
  const session = useAuthStore((state) => state.session)
  const isRecoveryMode = useAuthStore((state) => state.isRecoveryMode)
  const {
    control,
    handleSubmit,
    setFocus,
    formState: { isValid }
  } = useForm({
    resolver: zodResolver(newPasswordSchema),
    mode: 'onChange',
    defaultValues: { password: '', confirmation: '' }
  })
  const [password, confirmation] = useWatch({
    control,
    name: ['password', 'confirmation']
  })
  const update = useUpdatePassword()

  // Guarda solo la contraseña validada, sin enviar el campo de confirmación.
  const submit = handleSubmit(({ password: validatedPassword }) => {
    if (!update.isPending) update.mutate({ password: validatedPassword })
  })

  if (update.passwordUpdated) {
    return (
      <AuthPage
        emblem={<StatusEmblem icon="link" />}
        showBack={false}
        title="Tu contraseña está actualizada"
        description="Estamos cerrando la sesión temporal para que vuelvas a entrar con tu contraseña nueva."
      >
        <AuthErrorBanner
          message={
            update.error
              ? 'La contraseña cambió, pero falta cerrar la sesión. Vuelve a intentarlo.'
              : undefined
          }
          occurrence={update.submittedAt}
        />
        <PrimaryButton
          loading={update.isPending}
          onPress={() => update.mutate({ password })}
        >
          Finalizar recuperación
        </PrimaryButton>
      </AuthPage>
    )
  }

  if (!session || !isRecoveryMode) {
    return (
      <AuthPage
        emblem={<StatusEmblem icon="error" />}
        title="Necesitas un enlace válido"
        description="Solicita un nuevo enlace de recuperación para elegir tu contraseña."
      >
        <Link href="/(auth)/forgot-password" replace asChild>
          <PrimaryButton>Solicitar recuperación</PrimaryButton>
        </Link>
      </AuthPage>
    )
  }

  return (
    <AuthPage
      title={
        <>
          Una contraseña{' '}
          <Text className="font-display-it text-accent-text">nueva</Text>
        </>
      }
      description="Usa una contraseña exclusiva para Lexa. Al guardarla, volverás a iniciar sesión."
    >
      <View className="gap-3">
        <AuthErrorBanner
          message={update.error?.message}
          occurrence={update.submittedAt}
        />
        <Controller
          control={control}
          name="password"
          render={({ field, fieldState }) => (
            <AuthField
              ref={field.ref}
              label="Nueva contraseña"
              icon={Lock}
              isPassword
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              placeholder="Mínimo 8 caracteres"
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => setFocus('confirmation')}
            />
          )}
        />
        <Controller
          control={control}
          name="confirmation"
          render={({ field, fieldState }) => (
            <AuthField
              ref={field.ref}
              label="Confirmar contraseña"
              icon={Lock}
              isPassword
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          )}
        />
        <PasswordRequirements password={password} confirmation={confirmation} />
        <PrimaryButton
          disabled={!isValid}
          loading={update.isPending}
          onPress={submit}
        >
          Guardar contraseña
        </PrimaryButton>
      </View>
    </AuthPage>
  )
}
