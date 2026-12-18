import { Button } from '~/components/ui/Button'
import { ListSkeleton } from '~/components/ui/ListSkeleton'
import { FlashList } from '@shopify/flash-list'
import { useRouter } from 'expo-router'
import {
  ChevronLeft,
  Heart,
  MessageCircle,
  Pencil,
  Trash2
} from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  GestureResponderEvent,
  Pressable,
  Text,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SpoilerText } from '~/features/reviews/components/SpoilerText'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { BookCover } from '~/components/ui/BookCover'
import { StarRating } from '~/components/ui/StarRating'
import { useDeleteMyReview } from '~/features/reviews/hooks/useDeleteMyReview'
import { useMyReviews } from '~/features/reviews/hooks/useMyReviews'
import type { ReviewWithBook } from '~/features/reviews/reviews.queries'
import { formatRelativeTime } from '~/lib/utils'
import { useColors } from '~/theme/colors'

// ─── Review card ──────────────────────────────────────────────

// Renderiza una reseña sin exponer su texto marcado hasta que el lector lo solicite.
function ReviewCard({
  review,
  onPress,
  onDelete
}: {
  review: ReviewWithBook
  onPress: () => void
  onDelete: () => void
}) {
  const c = useColors()
  const router = useRouter()
  const { t } = useTranslation()
  const rating = review.user_books?.rating ?? null

  // Evita que una acción de la tarjeta active también la navegación del contenedor.
  function stopProp(e: GestureResponderEvent) {
    e.stopPropagation()
  }

  return (
    <Pressable
      onPress={onPress}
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

        {/* Date + edited badge */}
        <View className="items-end gap-1 shrink-0">
          <Text className="text-[13px] font-body text-t2">
            {formatRelativeTime(review.created_at)}
          </Text>
          {review.edited_at && (
            <View className="rounded-full border border-border-subtle bg-sr px-2 py-0.5">
              <Text className="font-body-md text-[13px] text-accent-text">
                {t('reviews.edited')}
              </Text>
            </View>
          )}
        </View>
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
      <View className="flex-row flex-wrap items-center gap-x-2 border-t border-border-subtle px-3.5 pb-2.5 pt-2">
        <View className="min-h-12 flex-row items-center gap-1.5 px-2">
          <Heart size={16} color={c.t3} strokeWidth={1.8} />
          <Text className="font-body text-sm tabular-nums text-t2">
            {review.likes_count ?? 0}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('stitch.catalog.comments')}
          onPress={(event) => {
            event.stopPropagation()
            router.push({
              pathname: '/comments/[id]',
              params: { id: review.id, type: 'review' }
            })
          }}
          className="min-h-12 flex-row items-center gap-1.5 rounded-md px-2 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <MessageCircle size={16} color={c.t3} strokeWidth={1.8} />
          <Text className="font-body text-sm tabular-nums text-t2">
            {review.comments_count ?? 0}
          </Text>
        </Pressable>

        <View className="flex-1" />

        <Pressable
          onPress={(e) => {
            stopProp(e)
            onPress()
          }}
          accessibilityRole="button"
          className="min-h-12 flex-row items-center gap-1.5 rounded-md px-2.5 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          hitSlop={4}
        >
          <Pencil size={16} color={c.t2} strokeWidth={1.8} />
          <Text className="font-body text-sm text-t2">{t('common.edit')}</Text>
        </Pressable>

        <Pressable
          onPress={(e) => {
            stopProp(e)
            onDelete()
          }}
          accessibilityRole="button"
          className="min-h-12 flex-row items-center gap-1.5 rounded-md px-2.5 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          hitSlop={8}
        >
          <Trash2 size={16} color={c.error} strokeWidth={1.8} />
          <Text className="font-body text-sm text-error">
            {t('common.delete')}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  )
}

// ─── Screen ───────────────────────────────────────────────────

// Consulta las reseñas propias y confirma su retirada sin perderlas si falla el servidor.
export default function MyReviewsScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const c = useColors()
  const { t } = useTranslation()

  const {
    reviews,
    isLoading,
    isError,
    refetch,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage
  } = useMyReviews()

  const deleteMutation = useDeleteMyReview()

  const [deleting, setDeleting] = useState<ReviewWithBook | null>(null)
  // Confirma el borrado antes de modificar la reseña persistida.
  function handleDelete(review: ReviewWithBook) {
    deleteMutation.reset()
    setDeleting(review)
  }

  // Abre la edición real desde Mis reseñas.
  function handlePress(review: ReviewWithBook) {
    router.push({ pathname: '/review/new', params: { bookId: review.book_id } })
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <View className="w-full max-w-[680px] flex-1 self-center">
        {deleting && (
          <ConfirmDialog
            title={t('reviews.deleteTitle')}
            description={t('reviews.deleteHint')}
            pending={deleteMutation.isPending}
            error={
              deleteMutation.isError ? t('reviews.deleteError') : undefined
            }
            onConfirm={() =>
              deleteMutation.mutate(deleting.id, {
                onSuccess: () => setDeleting(null)
              })
            }
            onClose={() => setDeleting(null)}
          />
        )}
        <View className="flex-row items-center gap-2 border-b border-border-subtle px-4 py-2.5">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            onPress={() => router.back()}
          >
            <ChevronLeft size={24} color={c.text} strokeWidth={1.8} />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="flex-1 font-display-sb text-xl tracking-tight text-text"
          >
            {t('stitch.catalog.myReviews')}
          </Text>
          {!isLoading && (
            <Text className="font-body text-sm tabular-nums text-t2">
              {reviews.length}
            </Text>
          )}
        </View>

        {isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <View className="gap-3 p-5">
            <Text
              accessibilityRole="alert"
              className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
            >
              {t('reviews.loadError')}
            </Text>
            <Button
              label={t('common.retry')}
              variant="secondary"
              onPress={() => void refetch()}
            />
          </View>
        ) : reviews.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-3 px-8">
            <Text className="text-center font-display-sb text-lg text-text">
              {t('stitch.catalog.myReviewsEmpty')}
            </Text>
            <Text className="text-center font-body text-sm leading-5 text-t2">
              {t('stitch.catalog.myReviewsHint')}
            </Text>
            <View className="mt-2">
              <Button
                label={t('stitch.catalog.findBooks')}
                variant="primary"
                onPress={() => router.navigate('/(tabs)/search' as any)}
              />
            </View>
          </View>
        ) : (
          <FlashList
            data={reviews}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
            renderItem={({ item }) => (
              <ReviewCard
                review={item}
                onPress={() => handlePress(item)}
                onDelete={() => handleDelete(item)}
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
