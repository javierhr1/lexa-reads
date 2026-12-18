import type { ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react-native'
import { alpha, rawDark, useColors } from '~/theme/colors'

// Muestra una hoja móvil o un diálogo centrado con espacio para teclado y áreas seguras.
export function BottomSheet({
  title,
  onClose,
  busy = false,
  children
}: {
  title: string
  onClose: () => void
  busy?: boolean
  children: ReactNode
}) {
  const { t } = useTranslation()
  const c = useColors()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const centered = width >= 768

  // Conserva el contenido montado mientras se guarda o confirma una acción.
  function close() {
    if (!busy) onClose()
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={close}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: centered ? 'center' : 'flex-end',
          paddingTop: insets.top,
          paddingBottom: centered ? insets.bottom : 0,
          paddingHorizontal: centered ? 16 : 0
        }}
      >
        <Pressable
          testID="bottom-sheet-backdrop"
          accessible={false}
          importantForAccessibility="no"
          disabled={busy}
          onPress={close}
          className="absolute inset-0"
          style={{ backgroundColor: alpha(rawDark.bg, 0.56) }}
        />
        <View
          accessibilityViewIsModal
          className={`w-full self-center border-border-subtle bg-surface ${centered ? 'max-w-[520px] rounded-lg border' : 'rounded-t-xl border-t'}`}
          style={{
            maxHeight: '90%',
            paddingBottom: centered ? 0 : insets.bottom
          }}
        >
          <View className="flex-row items-center gap-3 px-container pb-2 pt-3">
            <Text
              accessibilityRole="header"
              className="flex-1 font-display-sb text-[22px] text-text"
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={close}
              className="h-11 w-11 items-center justify-center rounded-md active:bg-sr disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X size={22} color={c.text} />
            </Pressable>
          </View>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            <View className="gap-4 px-container pb-6">{children}</View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
