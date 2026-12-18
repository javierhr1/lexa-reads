import { AlertCircle } from 'lucide-react-native'
import { useEffect } from 'react'
import { Text } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming
} from 'react-native-reanimated'
import { useColors } from '~/theme/colors'
import { hapticError } from '../utils/haptics'

// Anuncia el error dentro del flujo y acompaña su aparición con un movimiento breve.
export function AuthErrorBanner({
  message,
  occurrence
}: {
  message?: string
  occurrence?: number
}) {
  const c = useColors()
  const reducedMotion = useReducedMotion()
  const x = useSharedValue(0)
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }]
  }))

  useEffect(() => {
    if (!message) return
    void hapticError()
    if (!reducedMotion) {
      x.value = withSequence(
        withTiming(-6, { duration: 55 }),
        withTiming(6, { duration: 55 }),
        withTiming(-3, { duration: 55 }),
        withTiming(0, { duration: 55 })
      )
    }
  }, [message, occurrence, reducedMotion, x])

  if (!message) return null
  return (
    <Animated.View
      className="flex-row items-start gap-2 rounded-md bg-error-bg px-3 py-2.5"
      style={style}
    >
      <AlertCircle size={17} color={c.error} aria-hidden={true} />
      <Text
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className="flex-1 font-auth-body text-auth-label text-error"
      >
        {message}
      </Text>
    </Animated.View>
  )
}
