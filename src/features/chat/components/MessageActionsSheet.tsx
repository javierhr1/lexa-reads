import { useRef, useState } from 'react'
import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Button } from '~/components/ui/Button'
import { BottomSheet } from '~/components/ui/BottomSheet'
import type { ChatMessage } from '../chat.queries'
import { useDeleteMessage } from '../hooks/useDeleteMessage'

// Ofrece acciones de mensaje también en web y confirma el borrado antes de ejecutarlo.
export function MessageActionsSheet({
  message,
  isOwn,
  conversationId,
  onReply,
  onReport,
  onClose,
  canReply = true
}: {
  message: ChatMessage
  isOwn: boolean
  conversationId: string
  onReply: (message: ChatMessage) => void
  onReport: (message: ChatMessage) => void
  onClose: () => void
  canReply?: boolean
}) {
  const [confirming, setConfirming] = useState(false)
  const remove = useDeleteMessage(conversationId)
  const deleting = useRef(false)
  const { t } = useTranslation()

  // El mensaje sigue disponible y el diálogo abierto si el servidor rechaza la operación.
  function confirmDelete() {
    if (remove.isPending || deleting.current) return
    deleting.current = true
    remove.mutate(message.id, {
      onSuccess: onClose,
      onSettled: () => {
        deleting.current = false
      }
    })
  }

  return (
    <BottomSheet
      title={t(
        confirming ? 'chatStates.deleteTitle' : 'chatStates.messageOptions'
      )}
      onClose={() => {
        if (!deleting.current) onClose()
      }}
      busy={remove.isPending}
    >
      <Text numberOfLines={4} className="font-body text-base text-t2">
        {message.body}
      </Text>
      {confirming ? (
        <>
          <Text className="font-body text-base text-text">
            {t('chatStates.deleteHint')}
          </Text>
          {remove.isError && (
            <Text
              accessibilityRole="alert"
              className="font-body text-base text-error"
            >
              {t('chatStates.deleteError')}
            </Text>
          )}
          <Button
            label={t('common.delete')}
            onPress={confirmDelete}
            variant="destructive"
            loading={remove.isPending}
          />
          <Button
            label={t('common.cancel')}
            onPress={() => {
              if (!deleting.current) setConfirming(false)
            }}
            variant="secondary"
            disabled={remove.isPending}
          />
        </>
      ) : (
        <>
          <Button
            label={t('chatStates.reply')}
            onPress={() => {
              onReply(message)
              onClose()
            }}
            variant="secondary"
            disabled={!canReply}
          />
          {isOwn ? (
            <Button
              label={t('common.delete')}
              onPress={() => setConfirming(true)}
              variant="destructive"
            />
          ) : (
            <Button
              label={t('chatStates.report')}
              onPress={() => {
                onReport(message)
                onClose()
              }}
              variant="secondary"
            />
          )}
        </>
      )}
    </BottomSheet>
  )
}
