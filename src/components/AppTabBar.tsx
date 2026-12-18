import {
  Bell,
  BookOpen,
  Library,
  MessageCircle,
  Search,
  Settings,
  User,
  Users
} from 'lucide-react-native'
import type { ComponentProps } from 'react'
import { type Tabs, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { hapticSelection } from '~/features/auth/utils/haptics'
import { useUnreadCount } from '~/features/notifications/hooks/useUnreadCount'
import { useColors } from '~/theme/colors'
import { ThemeToggle } from './ThemeToggle'

const destinations = {
  feed: BookOpen,
  search: Search,
  library: Library,
  notifications: Bell,
  profile: User
} as const

const communityLinks = [
  { href: '/clubs', label: 'communityMenu.clubs', icon: Users },
  { href: '/messages', label: 'communityMenu.messages', icon: MessageCircle }
] as const

const focus =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'
const sidebarRow = `min-h-11 flex-row items-center gap-3 rounded-md border px-3 py-1.5 ${focus}`

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0]

// Adapta los mismos destinos y eventos a la barra inferior y al sidebar editorial.
export function AppTabBar({
  state,
  navigation
}: Pick<TabBarProps, 'state' | 'navigation'>) {
  const c = useColors()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const { width } = useWindowDimensions()
  const { data: unread = 0 } = useUnreadCount()
  const isDesktop = width >= 1024

  const tabs = state.routes.map((route, index) => {
    const name = route.name as keyof typeof destinations
    const Icon = destinations[name]
    if (!Icon) return null

    const selected = state.index === index
    const hasUnread = name === 'notifications' && unread > 0
    const badge = hasUnread && (
      <View
        className={`min-w-4 items-center rounded-full bg-error px-1 ${isDesktop ? '' : 'absolute -right-1 -top-1'}`}
      >
        <Text className="font-body-sb text-[10px] leading-[14px] text-on-accent tabular-nums">
          {unread > 99 ? '99+' : unread}
        </Text>
      </View>
    )

    return (
      <Pressable
        key={route.key}
        onPress={() => {
          // Permite cancelar el evento antes de cambiar de pestaña o activar la respuesta háptica.
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true
          })
          if (!selected && !event.defaultPrevented) {
            void hapticSelection()
            navigation.navigate(route.name)
          }
        }}
        onLongPress={() =>
          navigation.emit({ type: 'tabLongPress', target: route.key })
        }
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        aria-selected={selected}
        accessibilityLabel={
          hasUnread
            ? t('stitch.shell.unreadNotifications', { count: unread })
            : t(`stitch.shell.tabs.${name}`)
        }
        className={
          isDesktop
            ? `${sidebarRow} ${selected ? 'relative border-border-subtle bg-surface dark:bg-sh' : 'border-transparent hover:bg-sh active:bg-sh'}`
            : `min-h-16 min-w-0 items-center gap-1 px-0.5 py-2 active:opacity-70 ${name === 'notifications' ? 'flex-[1.26]' : 'flex-1'} ${focus}`
        }
      >
        {isDesktop && selected && (
          <View className="absolute left-1 top-1/2 -mt-2.5 h-5 w-[3px] rounded-full bg-accent-solid" />
        )}
        <View
          className={
            isDesktop
              ? ''
              : `relative h-7 w-9 items-center justify-center rounded-md ${selected ? 'bg-sr' : ''}`
          }
        >
          <Icon
            size={20}
            color={selected ? (isDesktop ? c.accentText : c.accentSolid) : c.t2}
            strokeWidth={selected ? 2.1 : 1.75}
          />
          {!isDesktop && badge}
        </View>
        <Text
          className={`${isDesktop ? 'flex-1 text-sm' : 'w-full text-center text-[11.5px] leading-[14px]'} ${selected ? 'text-accent-text' : 'text-t2'} ${isDesktop && selected ? 'font-body-sb' : 'font-body-md'}`}
        >
          {t(`stitch.shell.tabs.${name}`)}
        </Text>
        {isDesktop && badge}
      </Pressable>
    )
  })

  if (!isDesktop) {
    return (
      <View
        accessibilityRole="tablist"
        className="flex-row items-stretch border-t border-border-subtle bg-surface"
        style={{ paddingBottom: insets.bottom }}
      >
        {tabs}
      </View>
    )
  }

  return (
    <View
      className="w-[244px] shrink-0 border-r border-border-subtle bg-sr"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <ScrollView
        contentContainerClassName="flex-grow justify-between gap-4 px-4 py-6"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text
            accessibilityRole="header"
            className="mb-6 px-3 font-display-sb text-[26px] tracking-[-0.025em] text-text"
          >
            lexa
          </Text>
          <View
            accessibilityRole="tablist"
            aria-orientation="vertical"
            className="gap-1"
          >
            {tabs}
          </View>
          <View className="mt-4 gap-1 border-t border-border-subtle pt-4">
            {communityLinks.map(({ href, label, icon: Icon }) => (
              <Pressable
                key={href}
                accessibilityRole="button"
                className={
                  sidebarRow + ' border-transparent hover:bg-sh active:bg-sh'
                }
                onPress={() => router.push(href)}
              >
                <Icon size={20} color={c.t2} strokeWidth={1.75} />
                <Text className="shrink font-body-md text-sm text-t2">
                  {t(label)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View className="gap-1 border-t border-border-subtle pt-4">
          <ThemeToggle showLabel />
          <Pressable
            accessibilityRole="button"
            className={
              sidebarRow + ' border-transparent hover:bg-sh active:bg-sh'
            }
            onPress={() => router.push('/settings')}
          >
            <Settings size={20} color={c.t2} strokeWidth={1.75} />
            <Text className="shrink font-body-md text-sm text-t2">
              {t('profile.settings')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  )
}
