import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Skeleton } from './Skeleton'

// Anuncia la carga una vez y oculta los bloques decorativos a los lectores de pantalla.
export function ListSkeleton() {
  const { t } = useTranslation()
  return (
    <View accessibilityState={{ busy: true }} className="gap-6 p-5">
      <Text className="font-body text-base text-t2">
        {t('communityStates.loading')}
      </Text>
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="gap-6"
      >
        {[0, 1, 2, 3].map((row) => (
          <View key={row} className="flex-row gap-4">
            <Skeleton width={44} height={44} radius={22} animate={false} />
            <View className="flex-1 gap-2.5">
              <Skeleton width="65%" height={18} animate={false} />
              <Skeleton width="90%" height={14} animate={false} />
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
