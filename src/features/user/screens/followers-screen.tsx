import { useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronLeft } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '~/components/ui/Button'
import { ErrorState } from '~/components/ui/ErrorState'
import { ListSkeleton } from '~/components/ui/ListSkeleton'
import { StateView } from '~/components/ui/StateView'
import { SegmentedTabs } from '~/features/library/components/SegmentedTabs'
import { useAuthStore } from '~/stores/auth.store'
import { useColors } from '~/theme/colors'
import { UserCard } from '../components/UserCard'
import { useFollowers } from '../hooks/useFollowers'
import { useFollowing } from '../hooks/useFollowing'
import { useProfile } from '../hooks/useProfile'

// Pagina la comunidad visible con pestañas segmentadas y filas editoriales separadas por filetes.
export default function FollowersScreen() {
  const { username = '', tab } = useLocalSearchParams<{
    username: string
    tab?: string
  }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const c = useColors()
  const { t } = useTranslation()
  const viewer = useAuthStore((s) => s.user?.id)
  const [active, setActive] = useState<'followers' | 'following'>(
    tab === 'following' ? 'following' : 'followers'
  )
  const profile = useProfile(username)
  const visible =
    !!profile.data &&
    (!profile.data.is_private ||
      profile.data.id === viewer ||
      (profile.data.follow_status === 'accepted' &&
        !profile.isFetching &&
        !profile.isError))
  const userId = visible ? (profile.data?.id ?? '') : ''
  const followers = useFollowers(active === 'followers' ? userId : '')
  const following = useFollowing(active === 'following' ? userId : '')
  const query = active === 'followers' ? followers : following
  const items = query.data?.pages.flatMap((page) => page.items) ?? []

  const tabs = [
    {
      id: 'followers' as const,
      label: t('social.followers'),
      count: profile.data ? (profile.data.followers_count ?? 0) : undefined
    },
    {
      id: 'following' as const,
      label: t('social.following'),
      count: profile.data ? (profile.data.following_count ?? 0) : undefined
    }
  ]

  // Requiere un reintento explícito si falla una página y evita peticiones simultáneas.
  function loadMore() {
    if (query.hasNextPage && !query.isFetching && !query.isFetchNextPageError)
      void query.fetchNextPage()
  }

  // Mantiene una salida útil al abrir la comunidad desde un enlace externo.
  function back() {
    if (router.canGoBack()) router.back()
    else router.replace({ pathname: '/user/[username]', params: { username } })
  }

  return (
    <View
      className="flex-1 bg-bg"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right
      }}
    >
      <View className="w-full max-w-[680px] flex-1 self-center">
        <View className="flex-row items-center gap-2 border-b border-border-subtle px-container py-3">
          <Pressable
            onPress={back}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            className="h-11 w-11 items-center justify-center rounded-md hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft size={22} color={c.text} strokeWidth={1.75} />
          </Pressable>
          <View className="min-w-0 flex-1">
            <Text
              accessibilityRole="header"
              className="font-display-sb text-[26px] leading-[32px] tracking-[-0.02em] text-text"
            >
              {t('social.community')}
            </Text>
            <Text className="font-body text-xs text-t2" numberOfLines={1}>
              @{username}
            </Text>
          </View>
        </View>

        <View className="px-container pb-2 pt-4">
          <SegmentedTabs tabs={tabs} active={active} onChange={setActive} />
        </View>

        {profile.isPending ? (
          <ListSkeleton />
        ) : profile.isError ? (
          <ErrorState onRetry={() => void profile.refetch()} />
        ) : !profile.data ? (
          <StateView
            kind="empty"
            title={t('social.unavailable')}
            message={t('social.unavailableHint')}
          />
        ) : !visible ? (
          <StateView
            kind="private"
            title={t('social.privateAccount')}
            message={t('social.privateHint')}
          />
        ) : query.isPending ? (
          <ListSkeleton />
        ) : query.isError && !query.data ? (
          <ErrorState onRetry={() => void query.refetch()} />
        ) : (
          <FlashList
            key={active}
            data={items}
            keyExtractor={(item) => item.follow_id}
            renderItem={({ item }) => <UserCard user={item.user} />}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: Math.max(insets.bottom, 24)
            }}
            onEndReached={loadMore}
            onEndReachedThreshold={0.35}
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => void query.refetch()}
            ListEmptyComponent={
              <StateView
                kind="empty"
                title={t(`social.empty.${active}`)}
                message={t('social.communityHint')}
              />
            }
            ListFooterComponent={
              <View className="items-center gap-3 py-5">
                {query.isFetchingNextPage ? (
                  <ActivityIndicator color={c.text} />
                ) : query.isFetchNextPageError ? (
                  <View className="w-full gap-2 rounded-md bg-error-bg p-3">
                    <Text
                      accessibilityRole="alert"
                      className="font-body text-xs text-error"
                    >
                      {t('social.pageError')}
                    </Text>
                    <Button
                      label={t('common.retry')}
                      onPress={() => void query.fetchNextPage()}
                      variant="destructive"
                    />
                  </View>
                ) : query.hasNextPage ? (
                  <Button
                    label={t('social.loadMore')}
                    onPress={loadMore}
                    variant="secondary"
                  />
                ) : null}
              </View>
            }
          />
        )}
      </View>
    </View>
  )
}
