import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { Button } from '~/components/ui/Button'
import { Skeleton } from '~/components/ui/Skeleton'

// Encabezado editorial de sección con acción discreta y foco accesible.
export function ProfileSectionHeading({
  title,
  action,
  onAction
}: {
  title: string
  action?: string
  onAction?: () => void
}) {
  return (
    <View className="mb-3 flex-row flex-wrap items-center justify-between gap-x-3">
      <Text
        accessibilityRole="header"
        className="shrink font-display-sb text-[21px] leading-[28px] tracking-[-0.015em] text-text"
      >
        {title}
      </Text>
      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action}: ${title}`}
          onPress={onAction}
          className="min-h-11 justify-center rounded-md px-2 hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Text className="font-body-sb text-[13.5px] text-accent-text">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}

// Estado vacío sobrio con botón unificado para invitar a la acción sin encerrar el texto en una caja.
export function ProfileEmptyState({
  message,
  action,
  onAction
}: {
  message: string
  action?: string
  onAction?: () => void
}) {
  return (
    <View className="items-start gap-3 py-2">
      <Text className="max-w-[520px] font-body text-sm leading-6 text-t2">
        {message}
      </Text>
      {action && onAction ? (
        <Button label={action} onPress={onAction} variant="secondary" />
      ) : null}
    </View>
  )
}

// Evita que una colección cargando o con fallo se confunda con un estado vacío.
export function ProfileSectionBoundary({
  query,
  title,
  children
}: {
  query: { isPending: boolean; isError: boolean; refetch: () => unknown }
  title: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  if (query.isPending) {
    return (
      <View
        className="mx-container gap-3 border-b border-border-subtle py-6"
        accessibilityLabel={`${title}: ${t('common.loading')}`}
        accessibilityState={{ busy: true }}
        aria-busy
      >
        <Skeleton width="48%" height={26} animate={false} />
        <Skeleton height={88} radius={10} animate={false} />
      </View>
    )
  }
  if (query.isError) {
    return (
      <View className="mx-container border-b border-border-subtle py-6">
        <ProfileSectionHeading title={title} />
        <ProfileEmptyState
          message={t('profile.sectionError')}
          action={t('common.retry')}
          onAction={() => void query.refetch()}
        />
      </View>
    )
  }
  return <>{children}</>
}
