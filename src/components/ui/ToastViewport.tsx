import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useUIStore } from '~/stores/ui.store'
import { useColors } from '~/theme/colors'

const toastStyles = {
  error: {
    icon: AlertCircle,
    ink: 'error',
    panel: 'border-error/30 bg-error-bg',
    label: 'text-error'
  },
  success: {
    icon: CheckCircle2,
    ink: 'success',
    panel: 'border-success/30 bg-success-bg',
    label: 'text-success'
  },
  info: {
    icon: Info,
    ink: 'text',
    panel: 'border-border-subtle bg-surface',
    label: 'text-text'
  }
} as const

// Ubica los avisos semánticos junto al borde superior y permite cerrarlos.
export function ToastViewport() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const c = useColors()
  const { width } = useWindowDimensions()
  const toasts = useUIStore((state) => state.toasts)
  const removeToast = useUIStore((state) => state.removeToast)

  if (toasts.length === 0) return null
  const desktop = width >= 1024

  return (
    <View
      className={`absolute items-center ${desktop ? 'w-full max-w-[400px]' : 'inset-x-0 px-container'}`}
      style={{
        top: desktop ? 20 : insets.top + 8,
        right: desktop ? 24 : undefined,
        zIndex: 10,
        pointerEvents: 'box-none'
      }}
    >
      {toasts.map((toast) => {
        const { icon: Icon, ink, panel, label } = toastStyles[toast.type]
        return (
          <View
            key={toast.id}
            accessibilityRole={toast.type === 'error' ? 'alert' : undefined}
            accessibilityLiveRegion={
              toast.type === 'error' ? 'assertive' : 'polite'
            }
            className={`mb-2 min-h-14 w-full flex-row items-center gap-3 rounded-md border px-3 py-2 ${panel}`}
          >
            <Icon size={22} color={c[ink]} />
            <Text className={`min-w-0 flex-1 font-body text-sm ${label}`}>
              {toast.message}
            </Text>
            <Pressable
              onPress={() => removeToast(toast.id)}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              className="h-11 w-11 items-center justify-center rounded-md active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X size={19} color={c[ink]} />
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}
