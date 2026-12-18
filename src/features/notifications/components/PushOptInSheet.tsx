import { useRef } from 'react'
import { Bell } from 'lucide-react-native'
import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { BottomSheet } from '~/components/ui/BottomSheet'
import { Button } from '~/components/ui/Button'
import { useColors } from '~/theme/colors'
import { usePushOptIn } from '../hooks/usePushOptIn'

// Explica el permiso contextual y distingue la preferencia guardada del permiso concedido por el sistema.
export function PushOptInSheet({ onClose }: { onClose: () => void }) {
  const c = useColors()
  const { t } = useTranslation()
  const mutation = usePushOptIn()
  const running = useRef(false)

  // Conserva la hoja en caso de error y no anuncia una activación si el permiso fue rechazado.
  function submit(enable: boolean) {
    if (running.current || mutation.isPending) return
    running.current = true
    mutation.mutate(enable, {
      onSuccess: (result) => {
        if (!enable || result.enabled) onClose()
      },
      onSettled: () => {
        running.current = false
      }
    })
  }

  // Un cierre equivale a «Ahora no» y persiste la decisión para no repetir el aviso.
  function dismiss() {
    if (mutation.isPending) return
    if (mutation.data && !mutation.data.enabled) onClose()
    else submit(false)
  }

  const declined = mutation.data && !mutation.data.enabled
  return (
    <BottomSheet
      title={t('notifications.pushTitle')}
      onClose={dismiss}
      busy={mutation.isPending}
    >
      <Bell size={32} color={c.text} accessible={false} />
      <Text className="font-body text-base text-t2">
        {t('notifications.pushBody')}
      </Text>
      <Text className="font-body text-base text-t2">
        {t('pushPermission.systemHint')}
      </Text>
      {mutation.isError && (
        <Text
          accessibilityRole="alert"
          className="font-body text-base text-error"
        >
          {t('pushPermission.error')}
        </Text>
      )}
      {declined ? (
        <>
          <Text
            accessibilityRole="alert"
            className="font-body text-base text-text"
          >
            {t('pushPermission.declined')}
          </Text>
          <Button label={t('common.close')} onPress={onClose} />
        </>
      ) : (
        <>
          <Button
            label={t('notifications.pushEnable')}
            onPress={() => submit(true)}
            loading={mutation.isPending}
          />
          <Button
            label={t('notifications.pushNotNow')}
            onPress={dismiss}
            variant="secondary"
            disabled={mutation.isPending}
          />
        </>
      )}
    </BottomSheet>
  )
}
