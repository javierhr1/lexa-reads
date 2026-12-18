import { Star } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { BookCover } from '~/components/ui/BookCover'
import { useColors } from '~/theme/colors'
import type { LibraryRow } from '../library.queries'

interface Props {
  item: LibraryRow
  itemWidth: number
  onPress: () => void
}

// Presenta una lectura con ancho adaptable y una sola acción accesible para abrir su registro.
export function LibraryItem({ item, itemWidth, onPress }: Props) {
  const { i18n, t } = useTranslation()
  const c = useColors()
  const reducedMotion = useReducedMotion()
  const book = item.books

  if (!book) return null

  const progress =
    item.status === 'reading' && item.current_page != null && book.page_count
      ? Math.max(0, Math.min(1, item.current_page / book.page_count))
      : null
  const badge =
    progress !== null
      ? new Intl.NumberFormat(i18n.language, {
          style: 'percent'
        }).format(progress)
      : item.rating?.toLocaleString(i18n.language)
  const badgeLabel =
    progress !== null
      ? t('book.pagesShort', { count: item.current_page })
      : item.rating != null
        ? t('reading.rateValue', { value: item.rating })
        : undefined

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[book.title, book.authors?.join(', '), badgeLabel]
        .filter(Boolean)
        .join(', ')}
      className="mb-6 min-h-12 self-center rounded-[8px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      style={({ pressed }) => ({
        width: itemWidth,
        transform: pressed && !reducedMotion ? [{ scale: 0.98 }] : undefined
      })}
    >
      <View
        className="rounded-[6px]"
        style={{ boxShadow: '0 3px 8px rgba(0, 0, 0, 0.18)' }}
      >
        <View className="overflow-hidden rounded-[6px]">
          <BookCover
            book={book}
            width={itemWidth}
            height={Math.round(itemWidth * 1.5)}
          />
        </View>
        {badge && (
          <View className="absolute right-2 top-2 flex-row items-center gap-1 rounded-full border border-border-subtle bg-surface px-2 py-1">
            {progress === null && (
              <Star size={12} color={c.star} fill={c.star} aria-hidden />
            )}
            <Text className="font-body-sb text-[12px] tabular-nums text-text">
              {badge}
            </Text>
          </View>
        )}
      </View>
      <View className="mt-2 gap-0.5">
        <Text
          className="font-display-sb text-[15px] leading-[19px] text-text"
          numberOfLines={2}
        >
          {book.title}
        </Text>
        <Text className="font-body text-[13px] text-t2" numberOfLines={1}>
          {book.authors?.join(', ') || t('book.unknownAuthor')}
        </Text>
      </View>
    </Pressable>
  )
}
