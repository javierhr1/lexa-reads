import { useTranslation } from 'react-i18next'
import { useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'
import { AuthLink } from '~/features/auth/components/AuthLink'
import { AuthPage } from '~/features/auth/components/auth-page'
import { EmailDestinationCard } from '~/features/auth/components/EmailDestinationCard'
import { ResendAction } from '~/features/auth/components/ResendAction'
import { StatusEmblem } from '~/features/auth/components/StatusEmblem'
import { useResendCountdown } from '~/features/auth/hooks/use-resend-countdown'
import { useResendPasswordRecoveryLink } from '~/features/auth/hooks/useResetPassword'

// Indica cómo continuar la recuperación y permite reenviar sin mover el botón.
export default function RecoverySentScreen() {
  const { t } = useTranslation()
  const params = useLocalSearchParams<{ email?: string }>()
  const email = typeof params.email === 'string' ? params.email : ''
  const countdown = useResendCountdown()
  const resend = useResendPasswordRecoveryLink()

  return (
    <AuthPage
      emblem={<StatusEmblem icon="mail" />}
      title={
        <>
          {t('auth.directionA.checkEmailTitleLead') + ' '}
          <Text className="font-display-it text-accent-text">
            {t('auth.directionA.checkEmailTitleAccent')}
          </Text>
        </>
      }
      description={t('stitch.authUser.recoverySentIntro')}
    >
      <EmailDestinationCard email={email} />
      <Text className="font-auth-body text-auth-label text-t2">
        {t('stitch.authUser.recoverySentHint')}
      </Text>
      <ResendAction
        label={t('stitch.authUser.resendLink')}
        countdownLabel={t('auth.directionA.resendLinkCountdown')}
        seconds={countdown.seconds}
        disabled={!email}
        pending={resend.isPending}
        sent={resend.isSuccess}
        error={resend.error?.message}
        onResend={() =>
          resend.mutate({ email }, { onSuccess: countdown.restart })
        }
      />
      <View>
        <AuthLink href="/(auth)/forgot-password" replace>
          {t('stitch.authUser.anotherEmail')}
        </AuthLink>
        <AuthLink href="/(auth)/login" replace>
          {t('stitch.authUser.backLogin')}
        </AuthLink>
      </View>
    </AuthPage>
  )
}
