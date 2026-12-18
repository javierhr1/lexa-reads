import { useTranslation } from 'react-i18next'
import { View, useWindowDimensions } from 'react-native'
import { Skeleton } from '~/components/ui/Skeleton'
import { cn } from '~/lib/utils'

// Reserva el espacio de la ficha editorial, la tira de métricas y las primeras lecturas.
export function ProfileSkeleton() {
  const { t } = useTranslation()
  const { width, fontScale } = useWindowDimensions()
  const columns = Math.min(width, 720) / fontScale < 360 ? 2 : 4
  return (
    <View
      className="pt-2"
      accessibilityLabel={t('common.loading')}
      accessibilityState={{ busy: true }}
      aria-busy
    >
      <View className="mx-container gap-4 pb-6 pt-6">
        <View className="flex-row items-center gap-4">
          <Skeleton width={80} height={80} radius={40} animate={false} />
          <View className="flex-1 gap-2">
            <Skeleton width="72%" height={28} animate={false} />
            <Skeleton width="48%" height={18} animate={false} />
          </View>
        </View>
        <Skeleton width="84%" height={20} animate={false} />
      </View>

      <View className="mx-container flex-row flex-wrap border-y border-border-subtle">
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            className={cn(
              'items-center gap-2 py-3.5',
              (i + 1) % columns !== 0 && 'border-r border-border-subtle',
              columns === 2 && i < 2 && 'border-b border-border-subtle'
            )}
            style={{ width: `${100 / columns}%` }}
          >
            <Skeleton width={32} height={24} animate={false} />
            <Skeleton width={56} height={14} animate={false} />
          </View>
        ))}
      </View>

      <View className="mx-container gap-4 border-b border-border-subtle py-6">
        <Skeleton width="52%" height={26} animate={false} />
        <View className="flex-row gap-4 py-2">
          <Skeleton width={72} height={108} radius={6} animate={false} />
          <View className="flex-1 justify-center gap-3">
            <Skeleton width="88%" height={20} animate={false} />
            <Skeleton width="54%" height={16} animate={false} />
            <Skeleton height={6} radius={99} animate={false} />
          </View>
        </View>
      </View>

      <View className="mx-container gap-3 py-6">
        <Skeleton width="44%" height={26} animate={false} />
        <Skeleton height={84} radius={10} animate={false} />
      </View>
    </View>
  )
}
