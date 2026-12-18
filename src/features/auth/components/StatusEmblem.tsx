import { AlertCircle, Check, Link2, Mail, MailCheck } from 'lucide-react-native'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming
} from 'react-native-reanimated'
import { alpha, useColors } from '~/theme/colors'
import { hapticSuccess } from '../utils/haptics'

const icons = {
  mail: Mail,
  'mail-check': MailCheck,
  link: Link2,
  success: Check,
  error: AlertCircle
}

// Ilustra el estado del flujo y confirma el éxito con un único pulso.
export function StatusEmblem({ icon }: { icon: keyof typeof icons }) {
  const c = useColors()
  const reducedMotion = useReducedMotion()
  const successful = icon === 'success'
  const color = successful
    ? c.success
    : icon === 'error'
      ? c.error
      : c.accentText
  const Icon = icons[icon]
  const scale = useSharedValue(successful && !reducedMotion ? 0.92 : 1)
  const motion = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }))

  useEffect(() => {
    if (!successful) return
    void hapticSuccess()
    if (!reducedMotion)
      scale.value = withTiming(1, {
        duration: 260,
        easing: Easing.out(Easing.cubic)
      })
  }, [reducedMotion, scale, successful])

  return (
    <Animated.View
      className="mb-1 h-[88px] w-[88px] items-center justify-center rounded-full"
      style={[{ backgroundColor: alpha(color, 0.08) }, motion]}
      aria-hidden={true}
      importantForAccessibility="no-hide-descendants"
    >
      <View
        className="h-16 w-16 items-center justify-center rounded-full"
        style={{
          backgroundColor: successful
            ? c.successBg
            : icon === 'error'
              ? c.errorBg
              : alpha(color, 0.12)
        }}
      >
        <Icon size={27} color={color} strokeWidth={1.6} aria-hidden={true} />
      </View>
    </Animated.View>
  )
}
