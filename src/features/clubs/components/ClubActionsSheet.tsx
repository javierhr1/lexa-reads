import { useRef, useState } from 'react'
import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Button } from '~/components/ui/Button'
import { BottomSheet } from '~/components/ui/BottomSheet'
import { useClubMembership } from '../hooks/useClubMembership'

// Ofrece las acciones existentes del club y protege la salida con confirmación y reintento.
export function ClubActionsSheet({
  clubId,
  clubName,
  onReport,
  onClose
}: {
  clubId: string
  clubName: string
  onReport: () => void
  onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const membership = useClubMembership()
  const leaving = useRef(false)
  const { t } = useTranslation()

  // Mantiene el diálogo abierto si no se pudo abandonar el club.
  function leave() {
    if (membership.isPending || leaving.current) return
    leaving.current = true
    membership.mutate(
      { clubId, action: 'leave' },
      {
        onSuccess: onClose,
        onSettled: () => {
          leaving.current = false
        }
      }
    )
  }

  return (
    <BottomSheet
      title={t(confirming ? 'clubStates.leaveTitle' : 'clubStates.options')}
      onClose={() => {
        if (!leaving.current) onClose()
      }}
      busy={membership.isPending}
    >
      <Text className="font-display-sb text-lg text-text">{clubName}</Text>
      {confirming ? (
        <>
          <Text className="font-body text-base text-t2">
            {t('clubStates.leaveHint')}
          </Text>
          {membership.isError && (
            <Text
              accessibilityRole="alert"
              className="font-body text-base text-error"
            >
              {t('clubStates.leaveError')}
            </Text>
          )}
          <Button
            label={t('clubStates.leave')}
            onPress={leave}
            variant="destructive"
            loading={membership.isPending}
          />
          <Button
            label={t('common.cancel')}
            onPress={() => {
              if (leaving.current) return
              setConfirming(false)
              membership.reset()
            }}
            variant="secondary"
            disabled={membership.isPending}
          />
        </>
      ) : (
        <>
          <Button
            label={t('clubStates.leave')}
            onPress={() => setConfirming(true)}
            variant="secondary"
          />
          <Button
            label={t('clubStates.report')}
            onPress={() => {
              onClose()
              onReport()
            }}
            variant="secondary"
          />
        </>
      )}
    </BottomSheet>
  )
}
