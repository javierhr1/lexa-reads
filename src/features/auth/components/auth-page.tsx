import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { useRouter } from 'expo-router'
import { ChevronLeft, Moon, Sun } from 'lucide-react-native'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useThemeStore } from '~/stores/theme.store'
import { useColors } from '~/theme/colors'
import { authTypography } from '~/theme/typography'
import { BookFan } from './BookFan'
import { Wordmark } from './Wordmark'
import { hapticSelection } from '../utils/haptics'

// Centra el flujo de acceso y reserva un panel editorial cuando hay ancho suficiente.
export function AuthPage({
  title,
  description,
  children,
  emblem,
  showBack = true,
  welcome = false
}: {
  title: ReactNode
  description: string
  children: ReactNode
  emblem?: ReactNode
  showBack?: boolean
  welcome?: boolean
}) {
  const { t } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const desktop = width >= 1024
  const scheme = useThemeStore((state) => state.scheme)
  const setMode = useThemeStore((state) => state.setMode)
  const c = useColors()
  const ThemeIcon = scheme === 'dark' ? Sun : Moon

  // Guarda la preferencia y cambia el ambiente de lectura desde cualquier ruta de Auth.
  function toggleTheme() {
    void hapticSelection()
    setMode(scheme === 'dark' ? 'light' : 'dark')
  }

  return (
    <View className="flex-1 flex-row bg-bg">
      {desktop && (
        <View
          className="w-1/2 justify-between border-r border-border-subtle bg-sr px-12"
          style={{
            paddingTop: insets.top + 34,
            paddingBottom: insets.bottom + 36
          }}
        >
          <Wordmark size={36} />
          <BookFan />
          <Text className="max-w-[320px] font-display-it text-[22px] leading-7 text-t2">
            {t('auth.directionA.editorialQuote')}
          </Text>
        </View>
      )}
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          className="flex-row items-center justify-between px-6 pb-1"
          style={{ paddingTop: insets.top + (desktop ? 20 : 8) }}
        >
          {showBack ? (
            <Pressable
              className="-ml-2 h-11 w-11 items-center justify-center rounded-md active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(auth)')
              }
            >
              <ChevronLeft aria-hidden={true} size={22} color={c.text} />
            </Pressable>
          ) : welcome && !desktop ? (
            <Wordmark size={34} />
          ) : (
            <View />
          )}
          <Pressable
            className="h-11 w-11 items-center justify-center rounded-md active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            accessibilityRole="button"
            accessibilityLabel={t('auth.directionA.themeToggle')}
            onPress={toggleTheme}
          >
            <ThemeIcon aria-hidden={true} size={19} color={c.t2} />
          </Pressable>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 24,
            paddingTop: 12,
            paddingBottom: insets.bottom + (desktop ? 64 : 24)
          }}
        >
          <View
            className="w-full self-center gap-4"
            style={{ maxWidth: desktop ? 400 : 440 }}
          >
            {welcome && !desktop && <BookFan compact={width < 350} />}
            <View className={emblem ? 'items-center gap-2' : 'gap-2'}>
              {emblem}
              <Text
                accessibilityRole="header"
                className={emblem ? 'text-center text-text' : 'text-text'}
                style={welcome ? authTypography.hero : authTypography.title}
              >
                {title}
              </Text>
              <Text
                className={
                  emblem
                    ? 'text-center font-auth-body text-auth-sub text-t2'
                    : 'font-auth-body text-auth-sub text-t2'
                }
              >
                {description}
              </Text>
            </View>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}
