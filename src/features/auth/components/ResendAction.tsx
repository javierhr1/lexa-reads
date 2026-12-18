import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react-native'
import { Text, View } from 'react-native'
import { useColors } from '~/theme/colors'
import { AuthErrorBanner } from './AuthErrorBanner'
import { GhostButton } from './GhostButton'

// Mantiene la acción de reenvío visible durante la espera y confirma el resultado.
export function ResendAction({
  label,
  countdownLabel,
  seconds,
  disabled,
  pending,
  sent,
  error,
  onResend
}: {
  label: string
  countdownLabel: string
  seconds: number
  disabled: boolean
  pending: boolean
  sent: boolean
  error?: string
  onResend: () => void
}) {
  const { t } = useTranslation()
  const c = useColors()
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

  return (
    <View className="gap-2">
      <AuthErrorBanner message={error} />
      <GhostButton
        disabled={disabled || seconds > 0}
        loading={pending}
        onPress={onResend}
      >
        {seconds > 0 ? `${countdownLabel} ${time}` : label}
      </GhostButton>
      {sent && (
        <View className="flex-row items-center justify-center gap-1.5">
          <Check size={15} color={c.success} aria-hidden={true} />
          <Text
            accessibilityLiveRegion="polite"
            className="shrink font-auth-body-sb text-auth-caption text-success"
          >
            {t('auth.directionA.emailResent')}
          </Text>
        </View>
      )}
    </View>
  )
}
