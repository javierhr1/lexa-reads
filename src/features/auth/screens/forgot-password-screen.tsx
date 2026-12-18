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
          Retoma tus{' '}
          <Text className="font-display-it text-accent-text">lecturas</Text>
        </>
      }
      description="Escribe el correo de tu cuenta. Te enviaremos un enlace para elegir una contraseña nueva."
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
              label="Correo"
              icon={Mail}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              placeholder="tu@correo.com"
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="send"
              onSubmitEditing={submit}
            />
          )}
        />
        <PrimaryButton loading={request.isPending} onPress={submit}>
          Enviar enlace
        </PrimaryButton>
        <AuthLink href="/(auth)/login" replace>
          Volver a iniciar sesión
        </AuthLink>
      </View>
    </AuthPage>
  )
}
