import { forwardRef, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
  type View
} from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming
} from 'react-native-reanimated'
import { useColors } from '~/theme/colors'
import { hapticTap } from '../utils/haptics'

export type AuthButtonProps = Omit<PressableProps, 'children'> & {
  children: ReactNode
  loading?: boolean
  className?: string
}

const pressMotion = { duration: 120, easing: Easing.bezier(0.23, 1, 0.32, 1) }

// Comparte la respuesta táctil, la carga y la navegación web de las acciones de Auth.
export const AuthButton = forwardRef<
  View,
  AuthButtonProps & { primary?: boolean }
>(function AuthButton(
  {
    children,
    primary = false,
    loading = false,
    disabled = false,
    className = 'w-full',
    accessibilityLabel,
    onPress,
    onPressIn,
    onPressOut,
    ...rest
  },
  ref
) {
  const c = useColors()
  const reducedMotion = useReducedMotion()
  const scale = useSharedValue(1)
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }))
  const muted = disabled && !loading
  const unavailable = disabled || loading
  const textClass = muted ? 'text-t2' : primary ? 'text-on-accent' : 'text-text'

  return (
    <Animated.View className={className} style={pressStyle}>
      <Pressable
        {...rest}
        ref={ref}
        disabled={unavailable}
        accessibilityRole={rest.accessibilityRole ?? 'button'}
        accessibilityLabel={loading ? 'Cargando…' : accessibilityLabel}
        accessibilityState={{ disabled: unavailable, busy: loading }}
        className={`min-h-12 flex-row items-center justify-center gap-2 rounded-md px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${primary ? (muted ? 'bg-sh' : 'bg-accent-solid') : 'border border-control-border'}`}
        onPressIn={(event) => {
          if (!reducedMotion) scale.value = withTiming(0.98, pressMotion)
          onPressIn?.(event)
        }}
        onPressOut={(event) => {
          if (!reducedMotion) scale.value = withTiming(1, pressMotion)
          onPressOut?.(event)
        }}
        onPress={(event) => {
          void hapticTap()
          onPress?.(event)
        }}
      >
        {loading && (
          <ActivityIndicator
            size="small"
            color={primary ? c.onAccent : c.text}
          />
        )}
        {typeof children === 'string' ? (
          <Text
            className={`shrink text-center font-auth-body-sb text-auth-cta tabular-nums ${textClass}`}
          >
            {children}
          </Text>
        ) : (
          children
        )}
      </Pressable>
    </Animated.View>
  )
})
