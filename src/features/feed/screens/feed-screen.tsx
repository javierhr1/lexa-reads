import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FlashList } from '@shopify/flash-list'
import { FeedCard } from '~/features/feed/components/FeedCard'
import { FeedSkeleton } from '~/features/feed/components/FeedSkeleton'
import { useFeed } from '~/features/feed/hooks/useFeed'
import { UserCard } from '~/features/user/components/UserCard'
import { useSearchUsers } from '~/features/user/hooks/useSearchUsers'
import { QueryBoundary } from '~/components/ui/QueryBoundary'
import { Button } from '~/components/ui/Button'
import { StateView } from '~/components/ui/StateView'
import { useColors } from '~/theme/colors'
import { AppHeader } from '~/components/AppHeader'

// ─── Screen ───────────────────────────────────────────────────

// Presenta actividad reciente y propone lectores si todavía no hay contenido que mostrar.
export default function FeedScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const c = useColors()
  const { t } = useTranslation()

  const feedQuery = useFeed()
  const { isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = feedQuery
  const feedItems = feedQuery.data?.pages.flatMap((page) => page.items) ?? []
  const suggestions = useSearchUsers(
    '',
    feedQuery.data !== undefined && feedItems.length === 0
  )

  // Actualiza las páginas del feed conservando la actividad visible.
  function refreshFeed() {
    void refetch({ cancelRefetch: false })
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <AppHeader />

      <View className="w-full max-w-[680px] flex-1 self-center">
        <QueryBoundary
          query={{
            ...feedQuery,
            isError: feedQuery.isError && !feedQuery.data
          }}
          skeleton={<FeedSkeleton />}
        >
          {() => (
            <FlashList
              data={feedItems}
              renderItem={({ item }) => <FeedCard item={item} />}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: 72 }}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={feedQuery.isRefetching && !isFetchingNextPage}
                  onRefresh={refreshFeed}
                  tintColor={c.accentSolid}
                  colors={[c.accentSolid]}
                />
              }
              onEndReached={() => {
                if (hasNextPage && !feedQuery.isFetching) void fetchNextPage()
              }}
              onEndReachedThreshold={0.4}
              ListHeaderComponent={
                <View className="px-4 pt-6 pb-5 gap-2">
                  <Text
                    accessibilityRole="header"
                    className="font-display-sb text-[30px] leading-[34px] tracking-[-0.6px] text-text"
                  >
                    {t('stitch.social.feedTitle')}
                  </Text>
                  <Text className="font-body text-sm text-t2">
                    {t('stitch.social.following')}
                  </Text>
                  {feedQuery.isRefetchError && (
                    <Text
                      accessibilityRole="alert"
                      className="rounded-lg bg-error-bg px-3 py-2 font-body text-sm text-error"
                    >
                      {t('common.error')}
                    </Text>
                  )}
                </View>
              }
              ListEmptyComponent={
                <View className="gap-4 px-4">
                  <View className="rounded-[16px] border border-border-subtle bg-surface">
                    <StateView
                      title={t('feed.emptyTitle')}
                      message={t('feed.emptySubtitle')}
                    />
                    <View className="px-5 pb-5">
                      <Button
                        label={t('feed.findPeople')}
                        onPress={() => router.push('/(tabs)/search')}
                      />
                    </View>
                  </View>
                  {suggestions.data?.length ? (
                    <View className="gap-3">
                      <Text
                        accessibilityRole="header"
                        className="font-display-sb text-lg text-text"
                      >
                        {t('feed.suggestedReaders')}
                      </Text>
                      <View>
                        {suggestions.data.slice(0, 3).map((user) => (
                          <UserCard key={user.id} user={user} />
                        ))}
                      </View>
                    </View>
                  ) : null}
                </View>
              }
              ListFooterComponent={
                isFetchingNextPage ? (
                  <View className="py-4 items-center">
                    <ActivityIndicator color={c.accent} size="small" />
                  </View>
                ) : null
              }
            />
          )}
        </QueryBoundary>
      </View>
    </View>
  )
}
