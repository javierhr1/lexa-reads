import { useTranslation } from 'react-i18next'
import { Link } from 'expo-router'
import { Text, View } from 'react-native'
import { PrimaryButton } from '~/features/auth/components/PrimaryButton'
import { AuthLink } from '~/features/auth/components/AuthLink'
import { AuthPage } from '~/features/auth/components/auth-page'

// Presenta Lexa y ofrece las dos entradas al flujo de cuenta.
export default function WelcomeScreen() {
  const { t } = useTranslation()
  return (
    <AuthPage
      welcome
      showBack={false}
      title={
        <>
          {t('auth.directionA.welcomeTitleLead') + ' '}
          <Text className="font-display-it text-accent-text">
            {t('auth.directionA.welcomeTitleAccent')}
          </Text>
          .
        </>
      }
      description={t('auth.directionA.welcomeIntro')}
    >
      <View className="gap-1">
        <Link href="/(auth)/register" asChild>
          <PrimaryButton>{t('stitch.authUser.createMine')}</PrimaryButton>
        </Link>
        <AuthLink href="/(auth)/login" prefix={t('auth.alreadyHaveAccount')}>
          {t('auth.login')}
        </AuthLink>
      </View>
    </AuthPage>
  )
}
