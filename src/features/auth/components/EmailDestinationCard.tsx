import { Mail } from 'lucide-react-native'
import { Text, View } from 'react-native'
import { useColors } from '~/theme/colors'

// Muestra el destinatario del correo como un resumen seleccionable.
export function EmailDestinationCard({ email }: { email: string }) {
  const c = useColors()
  return (
    <View className="flex-row items-center gap-3 rounded-md border border-border-subtle bg-sr px-4 py-3.5">
      <Mail size={17} color={c.t2} aria-hidden={true} />
      <View className="min-w-0 flex-1">
        <Text className="font-body text-auth-caption text-t2">Enviado a</Text>
        <Text selectable className="font-body-md text-auth-sub text-text">
          {email || 'Vuelve a indicar tu correo.'}
        </Text>
      </View>
    </View>
  )
}
