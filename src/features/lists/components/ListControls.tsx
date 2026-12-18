import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ChevronLeft } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { Skeleton } from '~/components/ui/Skeleton'
import { hapticTap } from '~/features/auth/utils/haptics'
import { useColors } from '~/theme/colors'
import { cn } from '~/lib/utils'

// Sombra física sutil para las portadas 2:3 del módulo de listas.
export const COVER_SHADOW_STYLE = {
  boxShadow: '0 6px 16px rgba(18, 12, 8, 0.2), 0 1px 3px rgba(18, 12, 8, 0.14)'
} as const

// Sombra más ligera para portadas compactas en filas e índices.
export const ROW_COVER_SHADOW_STYLE = {
  boxShadow: '0 3px 8px rgba(18, 12, 8, 0.16), 0 1px 2px rgba(18, 12, 8, 0.1)'
} as const

// Presenta una barra superior editorial con salida accesible y acciones opcionales a la derecha.
export function ListHeader({
  title,
  onBack,
  right,
  maxWidthClass = 'max-w-[760px]'
}: {
  title?: string
  onBack?: () => void
  right?: ReactNode
  maxWidthClass?: string
}) {
  const c = useColors()
  const router = useRouter()
  const { t } = useTranslation()

  // Regresa al origen o al perfil cuando la ruta se abrió directamente.
  function handleBack() {
    void hapticTap()
    if (onBack) {
      onBack()
      return
    }
    if (router.canGoBack()) router.back()
    else router.replace('/profile')
  }

  return (
    <View className="border-b border-border-subtle bg-bg">
      <View
        className={cn(
          'w-full flex-row items-center justify-between gap-3 self-center px-container py-2.5',
          maxWidthClass
        )}
      >
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={handleBack}
            className="h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-sr hover:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft color={c.text} size={22} strokeWidth={1.8} />
          </Pressable>
          {title ? (
            <Text
              numberOfLines={1}
              className="min-w-0 flex-1 font-body-md text-[14px] text-t2"
            >
              {title}
            </Text>
          ) : null}
        </View>
        {right ? (
          <View className="shrink-0 flex-row items-center gap-2">{right}</View>
        ) : null}
      </View>
    </View>
  )
}

// Conserva la estructura editorial durante la carga según el tipo de vista de listas.
export function ListLoading({
  variant = 'detail'
}: {
  variant?: 'detail' | 'form' | 'selector'
}) {
  if (variant === 'form') {
    return (
      <View className="w-full max-w-[640px] gap-6 self-center px-container py-7">
        <View className="gap-2">
          <Skeleton width="62%" height={34} animate={false} />
          <Skeleton width="88%" height={18} animate={false} />
        </View>
        <View className="gap-2">
          <Skeleton width={84} height={16} animate={false} />
          <Skeleton height={48} animate={false} />
        </View>
        <View className="gap-2">
          <Skeleton width={120} height={16} animate={false} />
          <Skeleton height={116} animate={false} />
        </View>
        <View className="gap-2.5">
          <Skeleton width={92} height={16} animate={false} />
          <Skeleton height={74} animate={false} />
          <Skeleton height={74} animate={false} />
        </View>
      </View>
    )
  }

  if (variant === 'selector') {
    return (
      <View className="w-full max-w-[640px] gap-5 self-center px-container py-6">
        <Skeleton height={76} animate={false} />
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            className="flex-row items-center gap-3.5 border-b border-border-subtle pb-4"
          >
            <Skeleton width={40} height={60} radius={5} animate={false} />
            <View className="flex-1 gap-2">
              <Skeleton width="65%" height={18} animate={false} />
              <Skeleton width="40%" height={14} animate={false} />
            </View>
            <Skeleton width={24} height={24} radius={6} animate={false} />
          </View>
        ))}
      </View>
    )
  }

  return (
    <View className="w-full max-w-[760px] gap-6 self-center px-container py-7">
      <View className="flex-row items-end justify-center gap-4 rounded-card border border-border-subtle bg-sr py-7">
        <Skeleton width={72} height={108} radius={5} animate={false} />
        <Skeleton width={84} height={126} radius={5} animate={false} />
        <Skeleton width={72} height={108} radius={5} animate={false} />
      </View>
      <View className="gap-2.5">
        <Skeleton width="35%" height={16} animate={false} />
        <Skeleton width="72%" height={34} animate={false} />
        <Skeleton width="90%" height={20} animate={false} />
      </View>
      <View>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            className="flex-row items-center gap-3.5 border-b border-border-subtle py-4"
          >
            <Skeleton width={20} height={16} animate={false} />
            <Skeleton width={52} height={78} radius={5} animate={false} />
            <View className="flex-1 gap-2">
              <Skeleton width="68%" height={20} animate={false} />
              <Skeleton width="42%" height={14} animate={false} />
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
