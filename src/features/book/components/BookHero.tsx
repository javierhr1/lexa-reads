import { ChevronLeft, Share2, Star } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { catalogFacetsQueryOptions } from '../catalog.queries'
import { BookCover } from '~/components/ui/BookCover'
import { useColors } from '~/theme/colors'
import type { Tables } from '~/types/database'

interface BookHeroProps {
  book: Tables<'books'>
  averageRating?: number
  onBack: () => void
  onShare?: () => void
}

// Presenta la portada y la edición con una jerarquía tranquila y acciones accesibles.
export function BookHero({
  book,
  averageRating,
  onBack,
  onShare
}: BookHeroProps) {
  const c = useColors()
  const coverWidth = useWindowDimensions().width >= 768 ? 184 : 152
  const { t, i18n } = useTranslation()
  const facets = useQuery(catalogFacetsQueryOptions())
  const english = i18n.language.startsWith('en')
  const metadata = [
    book.publisher,
    book.page_count ? t('book.pagesLong', { count: book.page_count }) : null,
    book.published_year
  ]
    .filter(Boolean)
    .join(' \u00b7 ')

  return (
    <View className="pb-6">
      <View className="flex-row items-center justify-between px-container py-2">
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ChevronLeft size={24} color={c.text} strokeWidth={1.8} />
        </Pressable>
        {onShare && (
          <Pressable
            onPress={onShare}
            accessibilityRole="button"
            accessibilityLabel={t('common.share')}
            className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Share2 size={21} color={c.text} strokeWidth={1.8} />
          </Pressable>
        )}
      </View>
      <View className="items-center gap-6 px-container pt-3 md:flex-row md:gap-10 md:pt-6">
        <View
          className="rounded-md"
          style={{
            boxShadow:
              '0 8px 22px rgba(18, 12, 8, 0.22), 0 2px 5px rgba(18, 12, 8, 0.15)'
          }}
        >
          <BookCover book={book} width={coverWidth} height={coverWidth * 1.5} />
        </View>
        <View className="w-full min-w-0 items-center gap-3 md:w-auto md:flex-1 md:items-start">
          <Text
            accessibilityRole="header"
            selectable
            className="text-center font-display-sb text-[30px] leading-9 text-text md:text-left md:text-[34px] md:leading-10"
          >
            {book.title}
          </Text>
          <Text
            selectable
            className="text-center font-display-i text-md text-t2 md:text-left"
          >
            {book.authors?.join(', ') || t('book.unknownAuthor')}
          </Text>
          {averageRating != null && (
            <View
              accessible
              accessibilityLabel={
                t('community.rating') +
                ': ' +
                averageRating.toLocaleString(i18n.language, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1
                })
              }
              className="flex-row items-center gap-2"
            >
              <Star size={18} fill="#E8C05A" color={c.star} />
              <Text className="font-body-sb text-sm tabular-nums text-text">
                {averageRating.toLocaleString(i18n.language, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1
                })}
              </Text>
            </View>
          )}
          {!!book.genres?.length && (
            <View className="flex-row flex-wrap justify-center gap-2 md:justify-start">
              {book.genres.map((genre) => {
                // Usa la etiqueta localizada del catálogo con el género canónico como respaldo.
                const facet = facets.data?.find(
                  (item) => item.kind === 'genre' && item.value === genre
                )
                return (
                  <Text
                    key={genre}
                    className="rounded-full border border-border-subtle bg-sr px-3 py-1 font-body-md text-[13px] text-t2"
                  >
                    {(english ? facet?.label_en : facet?.label_es) || genre}
                  </Text>
                )
              })}
            </View>
          )}
          {!!metadata && (
            <Text className="text-center font-body text-sm tabular-nums text-t2 md:text-left">
              {metadata}
            </Text>
          )}
        </View>
      </View>
    </View>
  )
}
