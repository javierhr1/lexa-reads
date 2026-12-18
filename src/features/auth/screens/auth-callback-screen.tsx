import { useTranslation } from 'react-i18next'
import * as Linking from 'expo-linking'
import { Link, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { AuthPage } from '~/features/auth/components/auth-page'
import { PrimaryButton, GhostButton } from '~/features/auth/components'
import { StatusEmblem } from '~/features/auth/components/StatusEmblem'
import { completeAuthCallback } from '~/features/auth/auth-callback'
import { useColors } from '~/theme/colors'

type CallbackParams = Partial<
  Record<
    | 'code'
    | 'token_hash'
    | 'type'
    | 'flow'
    | 'access_token'
    | 'refresh_token'
    | 'invalid',
    string
  >
>

// Consume enlaces de cuenta y ofrece una salida si faltan credenciales o ya vencieron.
export default function AuthCallbackScreen() {
  const { t } = useTranslation()
  const url = Linking.useLinkingURL()
  const router = useRouter()
  const { invalid, code, token_hash, type, flow, access_token, refresh_token } =
    useLocalSearchParams<CallbackParams>()
  const c = useColors()

  useEffect(() => {
    if (invalid === '1') return
    let active = true
    // Reconstruye el enlace cuando el router entrega los datos sin una URL de lanzamiento.
    const queryParams = {
      code,
      token_hash,
      type,
      flow,
      access_token,
      refresh_token
    }
    const hasCredentials = code || token_hash || (access_token && refresh_token)
    const callback =
      url ||
      (hasCredentials
        ? Linking.createURL('auth-callback', { queryParams })
        : null)
    if (!callback) {
      router.replace({
        pathname: '/(auth)/auth-callback',
        params: { invalid: '1' }
      })
      return
    }

    completeAuthCallback(callback)
      .then(({ flow: verifiedFlow }) => {
        if (active)
          router.replace(
            verifiedFlow === 'recovery'
              ? '/(auth)/new-password'
              : '/(auth)/login'
          )
      })
      .catch(() => {
        // Retira de la ruta las credenciales rechazadas y muestra acciones de recuperación.
        if (active)
          router.replace({
            pathname: '/(auth)/auth-callback',
            params: { invalid: '1' }
          })
      })

    return () => {
      active = false
    }
  }, [
    url,
    router,
    invalid,
    code,
    token_hash,
    type,
    flow,
    access_token,
    refresh_token
  ])

  const failed = invalid === '1'
  return (
    <AuthPage
      showBack={failed}
      emblem={<StatusEmblem icon={failed ? 'error' : 'link'} />}
      title={
        failed ? t('stitch.authUser.invalidLink') : t('stitch.authUser.opening')
      }
      description={
        failed
          ? t('auth.directionA.invalidLinkHint')
          : t('stitch.authUser.validatingLink')
      }
    >
      {failed ? (
        <View className="gap-3">
          <Link href="/(auth)/login" replace asChild>
            <PrimaryButton>{t('stitch.authUser.backLogin')}</PrimaryButton>
          </Link>
          <Link href="/(auth)/forgot-password" replace asChild>
            <GhostButton>{t('stitch.authUser.requestRecovery')}</GhostButton>
          </Link>
          <Text className="text-center font-auth-body text-auth-caption text-t2">
            {t('stitch.authUser.confirmationHint')}
          </Text>
        </View>
      ) : (
        <ActivityIndicator
          accessibilityLabel={t('auth.directionA.validatingLinkLabel')}
          color={c.accentText}
        />
      )}
    </AuthPage>
  )
}
