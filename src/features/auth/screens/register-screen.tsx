import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'expo-router'
import { Check, Lock, Mail, User } from 'lucide-react-native'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Pressable, Text, View } from 'react-native'
import { z } from 'zod'
import { AuthField, PrimaryButton } from '~/features/auth/components'
import { AuthErrorBanner } from '~/features/auth/components/AuthErrorBanner'
import { AuthLink } from '~/features/auth/components/AuthLink'
import { AuthPage } from '~/features/auth/components/auth-page'
import { PasswordRequirements } from '~/features/auth/components/PasswordRequirements'
import { useRegister } from '~/features/auth/hooks/useRegister'
import { hapticSelection } from '~/features/auth/utils/haptics'
import { authEmail, authPassword } from '~/features/auth/utils/validation'
import { useColors } from '~/theme/colors'

const registerSchema = z.object({
  displayName: z.string().trim().min(1, 'Escribe tu nombre.'),
  email: authEmail,
  password: authPassword,
  terms: z
    .boolean()
    .refine(Boolean, 'Acepta los documentos legales para continuar.')
})

const documents = [
  ['terms', 'Términos', ', '],
  ['privacy', 'Privacidad', ', '],
  ['eula', 'Licencia de uso', ' y '],
  ['community', 'Normas de la comunidad', '.']
] as const

// Recoge los datos de alta y deja visibles los requisitos y enlaces legales.
export default function RegisterScreen() {
  const c = useColors()
  const {
    control,
    handleSubmit,
    setFocus,
    formState: { isValid }
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onChange',
    defaultValues: { displayName: '', email: '', password: '', terms: false }
  })
  const password = useWatch({ control, name: 'password' })
  const register = useRegister()

  // Envía solo los datos de cuenta tras comprobar la aceptación en el formulario.
  const submit = handleSubmit(
    ({ displayName, email, password: validatedPassword }) => {
      if (!register.isPending)
        register.mutate({ displayName, email, password: validatedPassword })
    }
  )

  return (
    <AuthPage
      title={
        <>
          Empieza tu{' '}
          <Text className="font-display-it text-accent-text">biblioteca</Text>
        </>
      }
      description="Crea tu cuenta en segundos y empieza a guardar tus libros."
    >
      <View className="gap-2.5">
        <AuthErrorBanner
          message={register.error?.message}
          occurrence={register.submittedAt}
        />
        <Controller
          control={control}
          name="displayName"
          render={({ field, fieldState }) => (
            <AuthField
              ref={field.ref}
              label="Nombre"
              icon={User}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              placeholder="¿Cómo te llamamos?"
              autoCapitalize="words"
              textContentType="name"
              autoComplete="name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => setFocus('email')}
            />
          )}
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
              placeholder="Mínimo 8 caracteres"
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          )}
        />
        <PasswordRequirements password={password} />
        <Controller
          control={control}
          name="terms"
          render={({ field, fieldState }) => (
            <View>
              <View className="flex-row items-center">
                <Pressable
                  ref={field.ref}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: field.value }}
                  aria-checked={field.value}
                  accessibilityLabel="Acepto los documentos legales de Lexa"
                  className="-ml-2 h-11 w-11 items-center justify-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  onBlur={field.onBlur}
                  onPress={() => {
                    void hapticSelection()
                    field.onChange(!field.value)
                  }}
                >
                  <View
                    className={`h-5 w-5 items-center justify-center rounded-sm border-2 ${field.value ? 'border-accent-solid bg-accent-solid' : 'border-control-border'}`}
                  >
                    {field.value && (
                      <Check size={13} color={c.onAccent} aria-hidden={true} />
                    )}
                  </View>
                </Pressable>
                <Text className="min-w-0 flex-1 font-body text-auth-caption text-t2">
                  Acepto los{' '}
                  {documents.map(([path, label, separator]) => (
                    <Text key={path}>
                      <Link
                        href={`https://lexareads.app/${path}`}
                        accessibilityRole="link"
                        className="rounded-sm font-body-sb text-accent-text underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        {label}
                      </Link>
                      {separator}
                    </Text>
                  ))}
                </Text>
              </View>
              {fieldState.error && (
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  className="font-body text-auth-caption text-error"
                >
                  {fieldState.error.message}
                </Text>
              )}
            </View>
          )}
        />
        <PrimaryButton
          disabled={!isValid}
          loading={register.isPending}
          onPress={submit}
        >
          Crear cuenta
        </PrimaryButton>
        <AuthLink href="/(auth)/login" prefix="¿Ya tienes cuenta?" replace>
          Iniciar sesión
        </AuthLink>
      </View>
    </AuthPage>
  )
}
