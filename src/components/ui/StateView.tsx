import { AlertCircle, BookOpen, Lock } from 'lucide-react-native'
import { Text, View } from 'react-native'
import { useColors } from '~/theme/colors'
import { Button } from './Button'

const icons = { error: AlertCircle, empty: BookOpen, private: Lock }

// Distingue los estados de error, vacío y privacidad y ofrece una acción cuando existe.
export function StateView({
  title,
  message,
  kind = 'empty',
  action,
  busy = false
}: {
  title: string
  message?: string
  kind?: keyof typeof icons
  action?: { label: string; onPress: () => void }
  busy?: boolean
}) {
  const c = useColors()
  const Icon = icons[kind]
  const error = kind === 'error'
  return (
    <View className="gap-3 px-5 py-6">
      <View
        className={`h-12 w-12 items-center justify-center rounded-full ${error ? 'bg-error-bg' : 'bg-sr'}`}
      >
        <Icon size={24} color={error ? c.error : c.t2} accessible={false} />
      </View>
      <Text
        accessibilityRole={error ? 'alert' : 'header'}
        className="font-display-sb text-lg text-text"
      >
        {title}
      </Text>
      {message && (
        <Text className="font-body text-sm leading-[21px] text-t2">
          {message}
        </Text>
      )}
      {action && <Button {...action} loading={busy} variant="secondary" />}
    </View>
  )
}
