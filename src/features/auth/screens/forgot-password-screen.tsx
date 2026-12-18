import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLocalSearchParams } from 'expo-router'
import { Mail } from 'lucide-react-native'
import { Controller, useForm } from 'react-hook-form'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { AuthField, PrimaryButton } from '~/features/auth/components'
import { AuthErrorBanner } from '~/features/auth/components/AuthErrorBanner'
import { AuthLink } from '~/features/auth/components/AuthLink'
import { AuthPage } from '~/features/auth/components/auth-page'
import { useRequestResetPassword } from '~/features/auth/hooks/useResetPassword'
import { authEmail } from '~/features/auth/utils/validation'

const recoverySchema = z.object({ email: authEmail })

// Solicita el enlace de recuperación con el correo que la persona ya haya escrito.
export default function ForgotPasswordScreen() {
  const { t } = useTranslation()
  const { email } = useLocalSearchParams<{ email?: string }>()
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(recoverySchema),
    mode: 'onBlur',
    defaultValues: { email: typeof email === 'string' ? email : '' }
  })
  const request = useRequestResetPassword()

  // Comparte el envío validado entre el teclado y el botón.
  const submit = handleSubmit((values) => {
    if (!request.isPending) request.mutate(values)
  })

  return (
    <AuthPage
      title={
        <>
          {t('auth.directionA.forgotTitleLead') + ' '}
          <Text className="font-display-it text-accent-text">
            {t('auth.directionA.forgotTitleAccent')}
          </Text>
        </>
      }
      description={t('stitch.authUser.recoveryIntro')}
    >
      <View className="gap-3">
        <AuthErrorBanner
          message={request.error?.message}
          occurrence={request.submittedAt}
        />
        <Controller
          control={control}
          name="email"
          render={({ field, fieldState }) => (
            <AuthField
              ref={field.ref}
              label={t('stitch.authUser.email')}
              icon={Mail}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.error?.message
                  ? t(fieldState.error.message)
                  : undefined
              }
              placeholder={t('stitch.authUser.emailPlaceholder')}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="send"
              onSubmitEditing={submit}
            />
          )}
        />
        <PrimaryButton loading={request.isPending} onPress={submit}>
          {t('stitch.authUser.sendLink')}
        </PrimaryButton>
        <AuthLink href="/(auth)/login" replace>
          {t('stitch.authUser.backLogin')}
        </AuthLink>
      </View>
    </AuthPage>
  )
}
