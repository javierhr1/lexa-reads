import { useTranslation } from 'react-i18next'
import { Link, useLocalSearchParams } from 'expo-router'
import { Text } from 'react-native'
import { AuthLink } from '~/features/auth/components/AuthLink'
import { AuthPage } from '~/features/auth/components/auth-page'
import { EmailDestinationCard } from '~/features/auth/components/EmailDestinationCard'
import { PrimaryButton } from '~/features/auth/components/PrimaryButton'
import { ResendAction } from '~/features/auth/components/ResendAction'
import { StatusEmblem } from '~/features/auth/components/StatusEmblem'
import { useResendConfirmation } from '~/features/auth/hooks/use-resend-confirmation'
import { useResendCountdown } from '~/features/auth/hooks/use-resend-countdown'

// Explica cómo confirmar la cuenta y conserva el correo al volver a iniciar sesión.
export default function ConfirmEmailScreen() {
  const { t } = useTranslation()
  const params = useLocalSearchParams<{ email?: string }>()
  const email = typeof params.email === 'string' ? params.email : ''
  const resend = useResendConfirmation()
  const countdown = useResendCountdown()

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
      description={t('auth.directionA.confirmIntro')}
    >
      <EmailDestinationCard email={email} />
      <Link
        href={{ pathname: '/(auth)/login', params: { email } }}
        replace
        asChild
      >
        <PrimaryButton>{t('stitch.authUser.confirmedLogin')}</PrimaryButton>
      </Link>
      <ResendAction
        label={t('stitch.authUser.resendConfirmation')}
        countdownLabel={t('auth.directionA.resendCountdown')}
        seconds={countdown.seconds}
        disabled={!email}
        pending={resend.isPending}
        sent={resend.isSuccess}
        error={resend.error?.message}
        onResend={() => resend.mutate(email, { onSuccess: countdown.restart })}
      />
      <AuthLink
        href="/(auth)/register"
        prefix={t('auth.directionA.wrongEmailPrefix')}
        replace
      >
        {t('auth.directionA.backRegister')}
      </AuthLink>
    </AuthPage>
  )
}
