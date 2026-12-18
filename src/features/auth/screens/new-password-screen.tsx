import { useTranslation } from 'react-i18next'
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
      message: 'auth.directionA.passwordMismatch'
    }
  )

// Permite cambiar la contraseña durante la sesión de recuperación o reintentar su cierre.
export default function NewPasswordScreen() {
  const { t } = useTranslation()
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
        title={t('stitch.authUser.passwordUpdated')}
        description={t('stitch.authUser.endingRecovery')}
      >
        <AuthErrorBanner
          message={
            update.error ? t('stitch.authUser.endRecoveryError') : undefined
          }
          occurrence={update.submittedAt}
        />
        <PrimaryButton
          loading={update.isPending}
          onPress={() => update.mutate({ password })}
        >
          {t('stitch.authUser.finishRecovery')}
        </PrimaryButton>
      </AuthPage>
    )
  }

  if (!session || !isRecoveryMode) {
    return (
      <AuthPage
        emblem={<StatusEmblem icon="error" />}
        title={t('stitch.authUser.validLinkNeeded')}
        description={t('stitch.authUser.requestNewLink')}
      >
        <Link href="/(auth)/forgot-password" replace asChild>
          <PrimaryButton>{t('stitch.authUser.requestRecovery')}</PrimaryButton>
        </Link>
      </AuthPage>
    )
  }

  return (
    <AuthPage
      title={
        <>
          {t('auth.directionA.newPasswordTitleLead') + ' '}
          <Text className="font-display-it text-accent-text">
            {t('auth.directionA.newPasswordTitleAccent')}
          </Text>
        </>
      }
      description={t('stitch.authUser.newPasswordIntro')}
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
              label={t('stitch.authUser.newPassword')}
              icon={Lock}
              isPassword
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.error?.message
                  ? t(fieldState.error.message)
                  : undefined
              }
              placeholder={t('auth.directionA.minPlaceholder')}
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
              label={t('stitch.authUser.confirmPassword')}
              icon={Lock}
              isPassword
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.error?.message
                  ? t(fieldState.error.message)
                  : undefined
              }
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
          {t('changePassword.save')}
        </PrimaryButton>
      </View>
    </AuthPage>
  )
}
