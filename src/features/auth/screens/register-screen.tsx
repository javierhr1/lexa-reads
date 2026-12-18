import { useTranslation } from 'react-i18next'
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
  displayName: z.string().trim().min(1, 'auth.directionA.nameRequired'),
  email: authEmail,
  password: authPassword,
  terms: z.boolean().refine(Boolean, 'auth.directionA.legalRequired')
})

const documents = [
  ['terms', 'stitch.authUser.terms', ', '],
  ['privacy', 'settings.privacy', ', '],
  ['eula', 'stitch.authUser.eula', 'auth.directionA.legalAnd'],
  ['community', 'settings.communityGuidelines', '.']
] as const

// Recoge los datos de alta y deja visibles los requisitos y enlaces legales.
export default function RegisterScreen() {
  const { t } = useTranslation()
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
          {t('auth.directionA.registerTitleLead') + ' '}
          <Text className="font-display-it text-accent-text">
            {t('auth.directionA.registerTitleAccent')}
          </Text>
        </>
      }
      description={t('auth.directionA.registerIntro')}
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
              label={t('editProfile.name')}
              icon={User}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={
                fieldState.error?.message
                  ? t(fieldState.error.message)
                  : undefined
              }
              placeholder={t('auth.directionA.namePlaceholder')}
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
              placeholder={t('auth.directionA.minPlaceholder')}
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
                  accessibilityLabel={t('stitch.authUser.acceptLegal')}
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
                <Text className="min-w-0 flex-1 font-auth-body text-auth-caption text-t2">
                  {t('auth.directionA.legalPrefix') + ' '}
                  {documents.map(([path, label, separator]) => (
                    <Text key={path}>
                      <Link
                        href={`https://lexareads.app/${path}`}
                        accessibilityRole="link"
                        className="rounded-sm font-auth-body-sb text-accent-text underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        {t(label)}
                      </Link>
                      {separator.startsWith('auth.') ? t(separator) : separator}
                    </Text>
                  ))}
                </Text>
              </View>
              {fieldState.error?.message && (
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  className="font-auth-body text-auth-caption text-error"
                >
                  {t(fieldState.error.message)}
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
          {t('stitch.authUser.create')}
        </PrimaryButton>
        <AuthLink
          href="/(auth)/login"
          prefix={t('auth.alreadyHaveAccount')}
          replace
        >
          {t('auth.login')}
        </AuthLink>
      </View>
    </AuthPage>
  )
}
