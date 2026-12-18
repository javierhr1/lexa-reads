import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLocalSearchParams } from 'expo-router'
import { Lock, Mail } from 'lucide-react-native'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Text, View } from 'react-native'
import { z } from 'zod'
import { AuthField, PrimaryButton } from '~/features/auth/components'
import { AuthErrorBanner } from '~/features/auth/components/AuthErrorBanner'
import { AuthLink } from '~/features/auth/components/AuthLink'
import { AuthPage } from '~/features/auth/components/auth-page'
import { useLogin } from '~/features/auth/hooks/useLogin'
import { authEmail } from '~/features/auth/utils/validation'

const loginSchema = z.object({
  email: authEmail,
  password: z.string().min(1, 'auth.directionA.passwordRequired')
})

// Valida las credenciales y conserva el correo al pasar a confirmación o recuperación.
export default function LoginScreen() {
  const { t } = useTranslation()
  const { email: initialEmail } = useLocalSearchParams<{ email?: string }>()
  const { control, handleSubmit, setFocus } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      email: typeof initialEmail === 'string' ? initialEmail : '',
      password: ''
    }
  })
  const email = useWatch({ control, name: 'email' })
  const login = useLogin()
  const original = login.error?.originalError
  const needsConfirmation = Boolean(
    (original &&
      typeof original === 'object' &&
      'code' in original &&
      original.code === 'email_not_confirmed') ||
    login.error?.message === 'Confirma tu correo antes de iniciar sesión'
  )

  // Envía las credenciales validadas y evita duplicar una petición activa.
  const submit = handleSubmit((values) => {
    if (!login.isPending) login.mutate(values)
  })

  return (
    <AuthPage
      title={
        <>
          {t('auth.directionA.loginTitleLead') + ' '}
          <Text className="font-display-it text-accent-text">
            {t('auth.directionA.loginTitleAccent')}
          </Text>
        </>
      }
      description={t('stitch.authUser.loginIntro')}
    >
      <View className="gap-3">
        <AuthErrorBanner
          message={
            needsConfirmation
              ? t('auth.directionA.unconfirmed')
              : login.error?.message
          }
          occurrence={login.submittedAt}
        />
        {needsConfirmation && (
          <AuthLink
            href={{
              pathname: '/(auth)/confirm-email',
              params: { email: login.variables?.email ?? email.trim() }
            }}
          >
            {t('stitch.authUser.resendConfirmation')}
          </AuthLink>
        )}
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
              textContentType="username"
              autoComplete="email"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => setFocus('password')}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field, fieldState }) => (
            <AuthField
              ref={field.ref}
              label={t('auth.password')}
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
              textContentType="password"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          )}
        />
        <AuthLink
          align="end"
          href={{
            pathname: '/(auth)/forgot-password',
            params: { email: email.trim() }
          }}
        >
          {t('auth.forgotPassword')}
        </AuthLink>
        <PrimaryButton loading={login.isPending} onPress={submit}>
          {t('auth.login')}
        </PrimaryButton>
        <AuthLink
          href="/(auth)/register"
          prefix={t('stitch.authUser.firstTime')}
          replace
        >
          {t('stitch.authUser.createAccount')}
        </AuthLink>
      </View>
    </AuthPage>
  )
}
