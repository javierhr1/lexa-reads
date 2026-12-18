import { useTranslation } from 'react-i18next'
import { Link } from 'expo-router'
import { AuthPage } from '~/features/auth/components/auth-page'
import { PrimaryButton } from '~/features/auth/components/PrimaryButton'
import { StatusEmblem } from '~/features/auth/components/StatusEmblem'

// Confirma el cambio de contraseña y reemplaza la ruta de recuperación.
export default function SuccessScreen() {
  const { t } = useTranslation()
  return (
    <AuthPage
      showBack={false}
      emblem={<StatusEmblem icon="success" />}
      title={t('stitch.authUser.allSet')}
      description={t('stitch.authUser.resetSuccess')}
    >
      <Link href="/(auth)/login" replace asChild>
        <PrimaryButton>{t('auth.login')}</PrimaryButton>
      </Link>
    </AuthPage>
  )
}
