import { View } from 'react-native'
import { Skeleton } from '~/components/ui/Skeleton'

// Reserva la composición compacta del feed mientras llega la actividad.
function FeedCardSkeleton() {
  return (
    <View className="mx-4 mb-3 gap-4 rounded-[16px] border border-border-subtle bg-surface p-4">
      <View className="min-h-11 flex-row items-center gap-3">
        <Skeleton width={40} height={40} radius={20} />
        <View className="flex-1 gap-2">
          <Skeleton width="55%" height={15} />
          <Skeleton width="35%" height={13} />
        </View>
      </View>
      <View className="flex-row items-center gap-4 rounded-[12px] bg-sr/60 p-3">
        <Skeleton width={64} height={96} radius={5} />
        <View className="flex-1 gap-2">
          <Skeleton width="80%" height={18} />
          <Skeleton width="60%" height={13} />
        </View>
      </View>
      <View className="min-h-11 flex-row items-center gap-4">
        <Skeleton width={24} height={20} />
        <Skeleton width={24} height={20} />
        <Skeleton width={24} height={20} />
        <Skeleton className="ml-auto" width={90} height={36} radius={18} />
      </View>
    </View>
  )
}

// Mantiene la misma jerarquía y separación que las tarjetas cargadas.
export function FeedSkeleton() {
  return (
    <View>
      <View className="gap-2 px-4 pb-5 pt-6">
        <Skeleton width="66%" height={34} />
        <Skeleton width="28%" height={20} />
      </View>
      <FeedCardSkeleton />
      <FeedCardSkeleton />
    </View>
  )
}
