import { Moon, Sun } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text } from 'react-native'
import { hapticSelection } from '~/features/auth/utils/haptics'
import { useThemeStore } from '~/stores/theme.store'
import { useColors } from '~/theme/colors'

// Cambia el tema desde ambas variantes del shell y guarda la preferencia elegida.
export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const { t } = useTranslation()
  const c = useColors()
  const scheme = useThemeStore((state) => state.scheme)
  const setMode = useThemeStore((state) => state.setMode)
  const Icon = scheme === 'dark' ? Sun : Moon
  const label = t('auth.directionA.themeToggle')

  // Alterna el esquema visible con respuesta háptica en dispositivos compatibles.
  function toggleTheme() {
    void hapticSelection()
    setMode(scheme === 'dark' ? 'light' : 'dark')
  }

  return (
    <Pressable
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`min-h-11 flex-row items-center gap-3 rounded-md hover:bg-sh active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${showLabel ? 'px-3' : 'w-11 justify-center'}`}
    >
      <Icon size={20} color={c.t2} strokeWidth={1.75} />
      {showLabel && (
        <Text className="shrink font-body-md text-sm text-t2">
          {t('stitch.shell.theme')}
        </Text>
      )}
    </Pressable>
  )
}
