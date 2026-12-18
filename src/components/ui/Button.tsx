import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, Text } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming
} from 'react-native-reanimated'
import { useColors } from '~/theme/colors'

const variants = {
  primary: {
    surface: 'bg-accent-solid',
    label: 'text-on-accent',
    ink: 'onAccent'
  },
  secondary: {
    surface: 'border border-border-subtle bg-sr',
    label: 'text-text',
    ink: 'text'
  },
  ghost: {
    surface: 'border border-control-border bg-transparent',
    label: 'text-text',
    ink: 'text'
  },
  destructive: {
    surface: 'border border-error/30 bg-error-bg',
    label: 'text-error',
    ink: 'error'
  }
} as const

// Presenta una acción accesible y conserva su etiqueta mientras se procesa.
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon
}: {
  label: string
  onPress: () => void
  variant?: keyof typeof variants
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
}) {
  const c = useColors()
  const reducedMotion = useReducedMotion()
  const scale = useSharedValue(1)
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }))
  const style = variants[variant]
  const blocked = disabled || loading

  // Responde a la pulsación sin animar cuando el sistema pide reducir el movimiento.
  function changeScale(value: number) {
    if (!reducedMotion) scale.value = withTiming(value, { duration: 120 })
  }

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: blocked, busy: loading }}
        disabled={blocked}
        onPress={onPress}
        onPressIn={() => changeScale(0.98)}
        onPressOut={() => changeScale(1)}
        className={`min-h-12 flex-row items-center justify-center gap-2 rounded-md px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${disabled ? 'bg-sh' : style.surface}`}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={disabled ? c.t2 : c[style.ink]}
          />
        ) : (
          icon
        )}
        <Text
          className={`shrink text-center font-body-sb text-base ${disabled ? 'text-t2' : style.label}`}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  )
}
