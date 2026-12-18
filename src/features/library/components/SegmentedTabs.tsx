import { Pressable, Text, View } from 'react-native'
import { hapticSelection } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'

// Mantiene la misma selección, foco y tipografía entre Biblioteca y Búsqueda.
export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange
}: {
  tabs: readonly { id: T; label: string; count?: number | string }[]
  active: T
  onChange: (id: T) => void
}) {
  const stackedOnMobile = tabs.length > 2

  // Cambia de pestaña solo cuando se elige una opción distinta.
  function select(id: T) {
    if (id === active) return
    void hapticSelection()
    onChange(id)
  }

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row gap-1 rounded-[14px] border border-border-subtle bg-sr p-1"
    >
      {tabs.map(({ id, label, count }) => {
        const selected = id === active
        const ink = selected
          ? 'font-body-sb text-accent-text'
          : 'font-body-md text-t2'
        return (
          <Pressable
            key={id}
            onPress={() => select(id)}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            accessibilityValue={
              typeof count === 'number' ? { text: String(count) } : undefined
            }
            aria-selected={selected}
            className={cn(
              'min-h-11 items-center justify-center rounded-[10px] py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
              stackedOnMobile
                ? 'grow flex-col gap-0.5 px-1.5 sm:flex-row sm:gap-1.5 sm:px-3'
                : 'flex-1 flex-row gap-1.5 px-2.5',
              selected ? 'bg-surface dark:bg-sh' : 'hover:bg-sh active:bg-sh'
            )}
          >
            <Text
              numberOfLines={1}
              className={cn('text-[13.5px] sm:text-[14px]', ink)}
            >
              {label}
            </Text>
            {count != null && (
              <Text className={cn('text-[13.5px] tabular-nums', ink)}>
                {count}
              </Text>
            )}
          </Pressable>
        )
      })}
    </View>
  )
}
