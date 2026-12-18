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
  password: z.string().min(1, 'Escribe tu contraseña.')
})

// Valida las credenciales y conserva el correo al pasar a confirmación o recuperación.
export default function LoginScreen() {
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
          Vuelve a tu{' '}
          <Text className="font-display-it text-accent-text">biblioteca</Text>
        </>
      }
      description="Tus lecturas, tus notas y la próxima historia que te espera."
    >
      <View className="gap-3">
        <AuthErrorBanner
          message={login.error?.message}
          occurrence={login.submittedAt}
        />
        {needsConfirmation && (
          <AuthLink
            href={{
              pathname: '/(auth)/confirm-email',
              params: { email: login.variables?.email ?? email.trim() }
            }}
          >
            Reenviar confirmación
          </AuthLink>
        )}
        <Controller
          control={control}
          name="email"
          render={({ field, fieldState }) => (
            <AuthField
              ref={field.ref}
              label="Correo"
              icon={Mail}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              placeholder="tu@correo.com"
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
              label="Contraseña"
              icon={Lock}
              isPassword
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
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
          ¿Olvidaste tu contraseña?
        </AuthLink>
        <PrimaryButton loading={login.isPending} onPress={submit}>
          Iniciar sesión
        </PrimaryButton>
        <AuthLink
          href="/(auth)/register"
          prefix="¿Tu primera vez en Lexa?"
          replace
        >
          Crear una cuenta
        </AuthLink>
      </View>
    </AuthPage>
  )
}
