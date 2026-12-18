import { useTranslation } from 'react-i18next'
import { Check, Circle } from 'lucide-react-native'
import { useEffect, useRef } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming
} from 'react-native-reanimated'
import { useColors } from '~/theme/colors'
import { hapticSelection } from '../utils/haptics'
import { hasPasswordNumber, passwordMinLength } from '../utils/validation'

// Comunica el estado de una regla con texto, icono y un cambio de fondo suave.
function Requirement({ label, met }: { label: string; met: boolean }) {
  const { t } = useTranslation()
  const c = useColors()
  const previous = useRef(met)
  const reducedMotion = useReducedMotion()
  const nextColor = met ? c.successBg : c.sr
  const backgroundColor = useSharedValue(nextColor)
  const style = useAnimatedStyle(() => ({
    backgroundColor: backgroundColor.value
  }))
  const Icon = met ? Check : Circle

  useEffect(() => {
    if (met && !previous.current) void hapticSelection()
    previous.current = met
    backgroundColor.value = reducedMotion
      ? nextColor
      : withTiming(nextColor, { duration: 150 })
  }, [backgroundColor, met, nextColor, reducedMotion])

  return (
    <Animated.View
      className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
      style={style}
    >
      <Icon aria-hidden={true} color={met ? c.success : c.t2} size={12} />
      <Text
        accessibilityLabel={`${label}, ${t(met ? 'auth.directionA.requirementMet' : 'auth.directionA.requirementPending')}`}
        className={`font-auth-body text-auth-caption ${met ? 'text-success' : 'text-t2'}`}
      >
        {label}
      </Text>
    </Animated.View>
  )
}

// Resume los requisitos de alta y agrega la coincidencia cuando hay confirmación.
export function PasswordRequirements({
  password,
  confirmation
}: {
  password: string
  confirmation?: string
}) {
  const { t } = useTranslation()
  return (
    <View className="flex-row flex-wrap gap-2">
      <Requirement
        label={t('auth.directionA.minBadge')}
        met={password.length >= passwordMinLength}
      />
      <Requirement
        label={t('auth.directionA.numberBadge')}
        met={hasPasswordNumber(password)}
      />
      {confirmation !== undefined && (
        <Requirement
          label={t('auth.directionA.matchBadge')}
          met={password !== '' && password === confirmation}
        />
      )}
    </View>
  )
}
