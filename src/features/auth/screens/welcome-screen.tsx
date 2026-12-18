import { Link } from 'expo-router'
import { Text, View } from 'react-native'
import { PrimaryButton } from '~/features/auth/components/PrimaryButton'
import { AuthLink } from '~/features/auth/components/AuthLink'
import { AuthPage } from '~/features/auth/components/auth-page'

// Presenta Lexa y ofrece las dos entradas al flujo de cuenta.
export default function WelcomeScreen() {
  return (
    <AuthPage
      welcome
      showBack={false}
      title={
        <>
          Haz sitio a tus{' '}
          <Text className="font-display-it text-accent-text">lecturas</Text>.
        </>
      }
      description="Guarda lo que lees, encuentra tu próxima historia y comparte lo que los libros te dejan."
    >
      <View className="gap-1">
        <Link href="/(auth)/register" asChild>
          <PrimaryButton>Crear mi cuenta</PrimaryButton>
        </Link>
        <AuthLink href="/(auth)/login" prefix="¿Ya tienes cuenta?">
          Iniciar sesión
        </AuthLink>
      </View>
    </AuthPage>
  )
}
