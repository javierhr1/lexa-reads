import { Link } from 'expo-router'
import { AuthPage } from '~/features/auth/components/auth-page'
import { PrimaryButton } from '~/features/auth/components/PrimaryButton'
import { StatusEmblem } from '~/features/auth/components/StatusEmblem'

// Confirma el cambio de contraseña y reemplaza la ruta de recuperación.
export default function SuccessScreen() {
  return (
    <AuthPage
      showBack={false}
      emblem={<StatusEmblem icon="success" />}
      title="¡Todo listo!"
      description="Tu contraseña ha sido actualizada. Ya puedes volver a iniciar sesión."
    >
      <Link href="/(auth)/login" replace asChild>
        <PrimaryButton>Iniciar sesión</PrimaryButton>
      </Link>
    </AuthPage>
  )
}
