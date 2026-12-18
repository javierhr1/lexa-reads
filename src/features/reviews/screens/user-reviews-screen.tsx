import { hapticTap } from '~/features/auth/utils/haptics'
import { ListSkeleton } from '~/components/ui/ListSkeleton'
import { FlashList } from '@shopify/flash-list'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronLeft, Heart, MessageCircle } from 'lucide-react-native'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { Button } from '~/components/ui/Button'
import { SpoilerText } from '~/features/reviews/components/SpoilerText'
import { BookCover } from '~/components/ui/BookCover'
import { StarRating } from '~/components/ui/StarRating'
import { useToggleReviewLike } from '~/features/feed/hooks/useToggleReviewLike'
import { useUserReviews } from '~/features/reviews/hooks/useUserReviews'
import type { ReviewWithBook } from '~/features/reviews/reviews.queries'
import { useProfile } from '~/features/user/hooks/useProfile'
import { formatRelativeTime } from '~/lib/utils'
import { useColors } from '~/theme/colors'
import { useAuthStore } from '~/stores/auth.store'

// Renderiza una reseña sin exponer su texto marcado hasta que el lector lo solicite.
function ReviewCard({
  review,
  onBookPress
}: {
  review: ReviewWithBook
  onBookPress: () => void
}) {
  const c = useColors()
  const router = useRouter()
  const { t } = useTranslation()
  const rating = review.user_books?.rating ?? null

  const { liked, count, toggle, isPending } = useToggleReviewLike(
    review.id,
    false,
    review.likes_count ?? 0
  )

  return (
    <Pressable
      onPress={onBookPress}
      className="bg-surface rounded-[16px] border border-border-subtle mb-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}
    >
      {/* Book row */}
      <View className="flex-row items-center gap-3 p-3 border-b border-border-subtle">
        <BookCover book={review.books as any} width={52} height={78} />
        <View className="flex-1 min-w-0">
          <Text
            className="font-display-sb text-lg text-text leading-6"
            numberOfLines={2}
          >
            {review.books?.title ?? ''}
          </Text>
          <Text
            className="text-[13px] font-body text-t2 mt-0.5"
            numberOfLines={1}
          >
            {review.books?.authors?.join(', ') ?? ''}
          </Text>
          {rating != null && (
            <View className="flex-row items-center gap-1.5 mt-1.5">
              <StarRating rating={rating} size={16} />
              <Text className="text-[13px] font-body-sb tabular-nums text-text">
                {rating}
              </Text>
            </View>
          )}
        </View>
        <Text className="text-[13px] font-body text-t2 shrink-0">
          {formatRelativeTime(review.created_at)}
        </Text>
      </View>

      {/* Body */}
      <View className="px-3.5 pt-3 pb-2.5">
        <SpoilerText
          body={review.body}
          containsSpoilers={!!review.contains_spoilers}
          contentId={review.id}
          numberOfLines={4}
        />
      </View>

      {/* Footer */}
      <View className="flex-row items-center gap-2 border-t border-border-subtle px-3.5 pb-2.5 pt-2">
        <Pressable
          onPress={(e) => {
            e.stopPropagation()
            void hapticTap()
            toggle()
          }}
          accessibilityRole="button"
          accessibilityLabel={t(
            liked ? 'stitch.catalog.unlike' : 'stitch.catalog.like'
          )}
          accessibilityState={{ selected: liked, disabled: isPending }}
          disabled={isPending}
          className="min-h-12 min-w-12 flex-row items-center gap-1.5 rounded-md px-2 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          hitSlop={4}
        >
          <Heart
            size={16}
            color={liked ? c.accent : c.t3}
            fill={liked ? c.accent : 'none'}
            strokeWidth={1.8}
          />
          <Text
            className="font-body text-sm tabular-nums"
            style={{ color: liked ? c.accent : c.t2 }}
          >
            {count}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('stitch.catalog.comments')}
          onPress={(e) => {
            e.stopPropagation()
            router.push({
              pathname: '/comments/[id]',
              params: { id: review.id, type: 'review' }
            })
          }}
          className="min-h-12 min-w-12 flex-row items-center gap-1.5 rounded-md px-2 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          hitSlop={8}
        >
          <MessageCircle size={16} color={c.t3} strokeWidth={1.8} />
          <Text className="font-body text-sm tabular-nums text-t2">
            {review.comments_count ?? 0}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  )
}

// Comprueba la relación antes de consultar reseñas y distingue privacidad, errores y ausencia de publicaciones.
export default function UserReviewsScreen() {
  const { username } = useLocalSearchParams<{ username: string }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const c = useColors()
  const currentUserId = useAuthStore((s) => s.user?.id)
  const { t } = useTranslation()
  const profileQuery = useProfile(username)
  const { data: profile, isLoading: profileLoading } = profileQuery
  const visible =
    !!profile &&
    (profile.id === currentUserId ||
      !profile.is_private ||
      (profile.follow_status === 'accepted' &&
        !profileQuery.isFetching &&
        !profileQuery.isError))

  const {
    reviews,
    isLoading: reviewsLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    refetch
  } = useUserReviews(visible ? (profile?.id ?? '') : '')

  const isLoading = profileLoading || (!!profile && reviewsLoading)
  const retryError = profileQuery.isError
    ? profileQuery.refetch
    : visible && isError
      ? refetch
      : null

  // Abre la ficha con el identificador estable de Lexa.
  function handleBookPress(review: ReviewWithBook) {
    const bookId = review.books?.id
    if (bookId) router.push(`/book/${bookId}` as any)
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[680px] flex-1 self-center">
        <View className="flex-row items-center gap-2 border-b border-border-subtle px-4 py-2.5">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            onPress={() => router.back()}
          >
            <ChevronLeft size={24} color={c.text} strokeWidth={1.8} />
          </Pressable>
          <View className="min-w-0 flex-1">
            <Text
              accessibilityRole="header"
              className="font-display-sb text-xl tracking-tight text-text"
              numberOfLines={1}
            >
              {t('stitch.catalog.reviews')}
            </Text>
            {profile && (
              <Text className="font-body text-[13px] text-t2">
                @{profile.username}
              </Text>
            )}
          </View>
          {!isLoading && (
            <Text className="font-body text-sm tabular-nums text-t2">
              {reviews.length}
            </Text>
          )}
        </View>

        {isLoading ? (
          <ListSkeleton />
        ) : retryError ? (
          <View className="gap-3 px-container py-6">
            <Text
              accessibilityRole="alert"
              className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
            >
              {t('reviews.loadError')}
            </Text>
            <Button
              label={t('common.retry')}
              variant="ghost"
              onPress={() => void retryError()}
            />
          </View>
        ) : !profile ? (
          <View className="px-container py-10">
            <Text className="font-body text-sm text-text">
              {t('social.unavailable')}
            </Text>
          </View>
        ) : !visible ? (
          <View className="px-container py-10 gap-3">
            <Text className="font-display-sb text-lg text-text text-center">
              {t('social.privateAccount')}
            </Text>
            <Text className="font-body text-sm text-t2 text-center">
              {t('social.privateHint')}
            </Text>
          </View>
        ) : reviews.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-2 px-8">
            <Text className="text-sm font-body-sb text-text text-center">
              {t('stitch.catalog.noReviews')}
            </Text>
            <Text className="text-[13px] font-body text-t2 text-center leading-[20px]">
              {t('stitch.catalog.userReviewsEmpty', {
                username: `@${profile.username}`
              })}
            </Text>
          </View>
        ) : (
          <FlashList
            data={reviews}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
            renderItem={({ item }) => (
              <ReviewCard
                review={item}
                onBookPress={() => handleBookPress(item)}
              />
            )}
            onEndReached={() => hasNextPage && fetchNextPage()}
            onEndReachedThreshold={0.3}
            ListFooterComponent={
              isFetchingNextPage ? (
                <ActivityIndicator color={c.accent} className="py-4" />
              ) : null
            }
          />
        )}
      </View>
    </View>
  )
}
