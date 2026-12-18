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
  const params = useLocalSearchParams<{ email?: string }>()
  const email = typeof params.email === 'string' ? params.email : ''
  const resend = useResendConfirmation()
  const countdown = useResendCountdown()

  return (
    <AuthPage
      emblem={<StatusEmblem icon="mail" />}
      title={
        <>
          Revisa tu{' '}
          <Text className="font-display-it text-accent-text">correo</Text>
        </>
      }
      description="Abre el enlace de confirmación que enviamos para entrar a tu biblioteca."
    >
      <EmailDestinationCard email={email} />
      <Link
        href={{ pathname: '/(auth)/login', params: { email } }}
        replace
        asChild
      >
        <PrimaryButton>Ya confirmé, iniciar sesión</PrimaryButton>
      </Link>
      <ResendAction
        label="Reenviar confirmación"
        countdownLabel="Reenviar en"
        seconds={countdown.seconds}
        disabled={!email}
        pending={resend.isPending}
        sent={resend.isSuccess}
        error={resend.error?.message}
        onResend={() => resend.mutate(email, { onSuccess: countdown.restart })}
      />
      <AuthLink href="/(auth)/register" prefix="¿Correo equivocado?" replace>
        Volver al registro
      </AuthLink>
    </AuthPage>
  )
}
