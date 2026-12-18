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
  const params = useLocalSearchParams<{ email?: string }>()
  const email = typeof params.email === 'string' ? params.email : ''
  const countdown = useResendCountdown()
  const resend = useResendPasswordRecoveryLink()

  return (
    <AuthPage
      emblem={<StatusEmblem icon="mail" />}
      title={
        <>
          Revisa tu{' '}
          <Text className="font-display-it text-accent-text">correo</Text>
        </>
      }
      description="Si existe una cuenta con este correo, te enviamos un enlace para elegir una contraseña nueva."
    >
      <EmailDestinationCard email={email} />
      <Text className="font-body text-auth-label text-t2">
        Abre el enlace en el dispositivo donde usas Lexa. Si no lo ves, revisa
        Spam o Promociones.
      </Text>
      <ResendAction
        label="Reenviar enlace"
        countdownLabel="Reenviar enlace en"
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
          Usar otro correo
        </AuthLink>
        <AuthLink href="/(auth)/login" replace>
          Volver a iniciar sesión
        </AuthLink>
      </View>
    </AuthPage>
  )
}
