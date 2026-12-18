import { useTranslation } from 'react-i18next'
import { Mail } from 'lucide-react-native'
import { Text, View } from 'react-native'
import { useColors } from '~/theme/colors'

// Muestra el destinatario del correo como un resumen seleccionable.
export function EmailDestinationCard({ email }: { email: string }) {
  const { t } = useTranslation()
  const c = useColors()
  return (
    <View className="flex-row items-center gap-3 rounded-md border border-border-subtle bg-sr px-4 py-3.5">
      <Mail size={17} color={c.t2} aria-hidden={true} />
      <View className="min-w-0 flex-1">
        <Text className="font-auth-body text-auth-caption text-t2">
          {t('auth.directionA.sentTo')}
        </Text>
        <Text selectable className="font-auth-body-md text-auth-sub text-text">
          {email || t('stitch.authUser.missingRecoveryEmail')}
        </Text>
      </View>
    </View>
  )
}
