import '../global.css'
import {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
  Newsreader_500Medium_Italic,
  Newsreader_600SemiBold
} from '@expo-google-fonts/newsreader'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { cssInterop } from 'nativewind'
import Animated from 'react-native-reanimated'
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_400Regular_Italic,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold
} from '@expo-google-fonts/playfair-display'
import {
  DMSans_300Light,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold
} from '@expo-google-fonts/dm-sans'
import { useEffect } from 'react'
import { AppState, Platform, View } from 'react-native'
import { Stack } from 'expo-router'
import { QueryClientProvider, focusManager } from '@tanstack/react-query'
import { I18nextProvider } from 'react-i18next'
import { useFonts } from 'expo-font'
import { useThemeStore } from '~/stores/theme.store'
import { queryClient } from '~/lib/query-client'
import i18n from '~/lib/i18n'
import { ConsentModal } from '~/features/user/components/ConsentModal'
import { ErrorBoundary } from '~/components/ErrorBoundary'
import { AuthGate } from '~/features/auth/components/auth-gate'
import { SessionStatus } from '~/features/auth/components/session-status'
import { ToastViewport } from '~/components/ui/ToastViewport'
import { useAuthSession } from '~/features/auth/hooks/use-auth-session'

// Aplica los tokens de NativeWind a las vistas que anima Reanimated.
cssInterop(Animated.View, { className: 'style' })

// Conserva la pantalla inicial hasta resolver la carga de fuentes.
void SplashScreen.preventAutoHideAsync().catch(() => {})

// Inicializa fuentes y proveedores; la funcionalidad de acceso mantiene una única sesión y un único callback.
function RootLayout() {
  const scheme = useThemeStore((state) => state.scheme)
  const { isLoading, restoreError, retryRestore } = useAuthSession()
  const [fontsLoaded, fontError] = useFonts({
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Newsreader_500Medium_Italic,
    Newsreader_600SemiBold,
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    DMSans_300Light,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold
  })

  // Refresca las consultas al volver a primer plano sin duplicar la renovación de Supabase.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (Platform.OS !== 'web') focusManager.setFocused(state === 'active')
    })
    return () => subscription.remove()
  }, [])

  // Oculta el splash también si una fuente falla para mantener el acceso disponible.
  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync().catch(() => {})
  }, [fontsLoaded, fontError])

  if (!fontsLoaded && !fontError) return null
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View className={scheme === 'dark' ? 'flex-1 dark' : 'flex-1'}>
        <ErrorBoundary>
          <I18nextProvider i18n={i18n}>
            <QueryClientProvider client={queryClient}>
              {isLoading || restoreError ? (
                <SessionStatus error={restoreError} onRetry={retryRestore} />
              ) : (
                <>
                  <AuthGate />
                  <ConsentModal />
                  <Stack screenOptions={{ headerShown: false }} />
                </>
              )}
              <ToastViewport />
            </QueryClientProvider>
          </I18nextProvider>
        </ErrorBoundary>
      </View>
    </GestureHandlerRootView>
  )
}

export default RootLayout
