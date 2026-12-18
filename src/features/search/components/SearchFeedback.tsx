import { View } from 'react-native'
import { Button } from '~/components/ui/Button'
import { StateView } from '~/components/ui/StateView'

// Presenta un estado del catálogo y destaca el alta manual cuando se buscó un ISBN.
export function SearchFeedback({
  title,
  message,
  action,
  onAction,
  kind,
  primary = false
}: {
  title: string
  message: string
  action?: string
  onAction?: () => void
  kind?: 'error' | 'empty'
  primary?: boolean
}) {
  const stateAction =
    action && onAction ? { label: action, onPress: onAction } : undefined

  return (
    <View className="mb-6 rounded-[14px] border border-border-subtle bg-surface">
      <StateView
        title={title}
        message={message}
        kind={kind}
        action={primary ? undefined : stateAction}
      />
      {primary && stateAction && (
        <View className="self-start px-5 pb-5">
          <Button {...stateAction} />
        </View>
      )}
    </View>
  )
}
