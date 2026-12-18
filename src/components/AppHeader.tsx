import { Text, useWindowDimensions, View } from 'react-native'
import { CommunityMenu } from '~/features/feed/components/CommunityMenu'
import { ThemeToggle } from './ThemeToggle'

// Muestra la marca y las acciones compartidas cuando la navegación vive abajo.
export function AppHeader() {
  const { width } = useWindowDimensions()
  if (width >= 1024) return null

  return (
    <View className="min-h-[56px] flex-row items-center justify-between gap-2 border-b border-border-subtle bg-bg px-container py-2">
      <Text
        accessibilityRole="header"
        className="font-display-sb text-[24px] tracking-[-0.02em] text-text"
      >
        lexa
      </Text>
      <View className="min-w-0 shrink flex-row items-center gap-1">
        <CommunityMenu />
        <ThemeToggle />
      </View>
    </View>
  )
}
