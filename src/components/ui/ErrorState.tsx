import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { StateView } from './StateView'

interface ErrorStateProps {
  onRetry?: () => void
  message?: string
}

// Centra el estado de error compartido y conserva la acción opcional de reintento.
export function ErrorState({ onRetry, message }: ErrorStateProps) {
  const { t } = useTranslation()
  return (
    <View className="flex-1 justify-center">
      <StateView
        kind="error"
        title={t('common.error')}
        message={message && message !== t('common.error') ? message : undefined}
        action={
          onRetry ? { label: t('common.retry'), onPress: onRetry } : undefined
        }
      />
    </View>
  )
}
