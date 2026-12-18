import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'

// Confirma operaciones destructivas y conserva el diálogo abierto para reintentar tras un error.
export function ConfirmDialog({
  title,
  description,
  pending,
  error,
  confirmLabel,
  onConfirm,
  onClose
}: {
  title: string
  description: string
  pending: boolean
  error?: string
  confirmLabel?: string
  onConfirm: () => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  return (
    <BottomSheet title={title} onClose={onClose} busy={pending}>
      <Text className="font-body text-sm leading-[21px] text-t2">
        {description}
      </Text>
      {error && (
        <Text
          accessibilityRole="alert"
          className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
        >
          {error}
        </Text>
      )}
      <View className="gap-2">
        <Button
          label={confirmLabel ?? t('common.delete')}
          onPress={onConfirm}
          variant="destructive"
          loading={pending}
        />
        <Button
          label={t('common.cancel')}
          onPress={onClose}
          variant="secondary"
          disabled={pending}
        />
      </View>
    </BottomSheet>
  )
}
