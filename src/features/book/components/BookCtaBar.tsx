import { hapticTap } from '~/features/auth/utils/haptics'
import {
  BookOpen,
  ChevronDown,
  ListPlus,
  Plus,
  Star
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { Skeleton } from '~/components/ui/Skeleton'
import { useColors } from '~/theme/colors'
import { type BookStatus, STATUS_META } from '~/lib/book-status'
import type { Tables } from '~/types/database'

interface BookCtaBarProps {
  book: Tables<'books'>
  status: BookStatus | null
  rating: number | null
  userBook: Tables<'user_books'> | null | undefined
  isPending: boolean
  onStatusPress: () => void
  onRatingPress: () => void
  onAddToList?: () => void
}

// Resume la lectura y ofrece un único acceso al editor, con valoración y listas a mano.
export function BookCtaBar({
  book,
  status,
  rating,
  userBook,
  isPending,
  onStatusPress,
  onRatingPress,
  onAddToList
}: BookCtaBarProps) {
  const c = useColors()
  const { t } = useTranslation()
  const currentPage = userBook?.current_page ?? null
  const pageCount = book.page_count ?? null
  // Incluye la página cero y limita el indicador a un porcentaje válido.
  const progress =
    status === 'reading' &&
    currentPage != null &&
    pageCount != null &&
    pageCount > 0
      ? Math.max(0, Math.min(100, Math.round((currentPage / pageCount) * 100)))
      : null
  // Confirma táctilmente las acciones que abren el registro o el selector.
  function pressAction(action: () => void) {
    void hapticTap()
    action()
  }

  const statusLabel = status
    ? t(STATUS_META[status].labelKey)
    : t('reading.add')

  return (
    <View className="mx-container mb-5 gap-3 rounded-card border border-border-subtle bg-surface p-3 md:p-4">
      <View className="gap-2 md:flex-row md:items-center">
        <View className="md:flex-1">
          {isPending ? (
            <View
              accessibilityLabel={t('common.loading')}
              accessibilityState={{ busy: true }}
              aria-busy
            >
              <Skeleton height={48} radius={999} animate={false} />
            </View>
          ) : (
            <Pressable
              onPress={() => pressAction(onStatusPress)}
              accessibilityRole="button"
              accessibilityLabel={[
                statusLabel,
                t('reading.manageStatus'),
                rating == null ? null : t('book.ratingValue', { rating })
              ]
                .filter(Boolean)
                .join('. ')}
              className={`min-h-12 flex-row items-center gap-3 rounded-full px-4 py-3 active:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${status ? 'border border-border-subtle bg-sr' : 'bg-accent-solid'}`}
            >
              {status ? (
                <BookOpen
                  size={21}
                  color={c.status[STATUS_META[status].colorRole]}
                />
              ) : (
                <Plus size={21} color={c.onAccent} />
              )}
              <Text
                className={`flex-1 font-body-sb text-sm ${status ? 'text-text' : 'text-on-accent'}`}
              >
                {statusLabel}
              </Text>
              {status && rating != null && (
                <View className="flex-row items-center gap-1">
                  <Star size={15} fill={c.star} color={c.star} />
                  <Text className="font-body-sb text-sm tabular-nums text-text">
                    {rating}
                  </Text>
                </View>
              )}
              <ChevronDown size={20} color={status ? c.text : c.onAccent} />
            </Pressable>
          )}
        </View>
        <View className="flex-row flex-wrap items-center justify-between gap-2 md:justify-end">
          {rating == null && (
            <Pressable
              onPress={() => pressAction(onRatingPress)}
              disabled={isPending}
              accessibilityRole="button"
              accessibilityLabel={t('reading.editRating')}
              accessibilityState={{ disabled: isPending }}
              className="min-h-12 flex-row items-center justify-center gap-2 rounded-md border border-border-subtle bg-sr px-3.5 py-2 active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Star size={19} color={c.text} />
              <Text className="font-body-md text-sm text-text">
                {t('book.rate')}
              </Text>
            </Pressable>
          )}
          {onAddToList && (
            <Pressable
              onPress={() => pressAction(onAddToList)}
              accessibilityRole="button"
              className="min-h-12 flex-row items-center justify-center gap-2 rounded-md border border-control-border bg-surface px-3.5 py-2 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <ListPlus size={20} color={c.text} />
              <Text className="font-body-md text-sm text-text">
                {t('reading.addToList')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
      {progress != null && (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('book.pageProgress', {
            current: currentPage,
            total: pageCount
          })}
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="gap-2 py-2"
        >
          <View className="flex-row flex-wrap justify-between gap-2">
            <Text className="font-body text-sm text-t2">
              {t('book.pageProgress', {
                current: currentPage,
                total: pageCount
              })}
            </Text>
            <Text className="font-body-sb text-sm tabular-nums text-text">
              {progress}%
            </Text>
          </View>
          <View className="h-1 rounded-full bg-sr overflow-hidden">
            <View
              className="h-full rounded-full"
              style={{
                width: `${progress}%`,
                backgroundColor: c.status.reading
              }}
            />
          </View>
        </View>
      )}
    </View>
  )
}
