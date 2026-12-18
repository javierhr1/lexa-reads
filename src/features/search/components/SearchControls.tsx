import type { ReactNode } from 'react'
import { Pressable, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SegmentedTabs } from '~/features/library/components/SegmentedTabs'
import { cn } from '~/lib/utils'

export type SearchTab = 'books' | 'users'
interface ActionProps {
  label: string
  onPress: () => void
  disabled?: boolean
  selected?: boolean
  icon?: ReactNode
}

// Comparte tamaño táctil, foco y tipografía entre las acciones de búsqueda.
export function SearchAction({
  label,
  onPress,
  disabled,
  selected,
  icon
}: ActionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      aria-disabled={disabled}
      aria-selected={selected}
      className={cn(
        'min-h-11 flex-row items-center justify-center gap-1 rounded-[10px] border px-2 py-2 sm:gap-1.5 sm:px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
        selected
          ? 'border-accent bg-sr'
          : 'border-control-border bg-surface hover:bg-sh active:bg-sr',
        disabled && 'opacity-50'
      )}
    >
      {icon}
      <Text
        numberOfLines={1}
        className={cn(
          'shrink text-center font-body-sb text-[13px] tabular-nums sm:text-[13.5px]',
          selected ? 'text-accent-text' : 'text-text'
        )}
      >
        {label}
      </Text>
    </Pressable>
  )
}

// Da un nombre accesible y un área táctil real a las acciones con icono.
export function SearchIconButton({
  label,
  onPress,
  children
}: ActionProps & { children: ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 shrink-0 items-center justify-center rounded-[10px] hover:bg-sr active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
    >
      {children}
    </Pressable>
  )
}

// Cambia el alcance sin perder la consulta y comunica la selección sin animación ornamental.
export function SearchTabs({
  active,
  onChange
}: {
  active: SearchTab
  onChange: (tab: SearchTab) => void
}) {
  const { t } = useTranslation()
  const tabs = [
    { id: 'books', label: t('search.tabBooks') },
    { id: 'users', label: t('search.tabUsers') }
  ] as const
  return <SegmentedTabs tabs={tabs} active={active} onChange={onChange} />
}
