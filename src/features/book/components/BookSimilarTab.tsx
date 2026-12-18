import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { Skeleton } from '~/components/ui/Skeleton'
import { BookCover } from '~/components/ui/BookCover'
import { useSimilarBooks } from '../hooks/useSimilarBooks'
import type { Tables } from '~/types/database'

// Recomienda fichas reales del catálogo que compartan al menos un género.
export function BookSimilarTab({ book }: { book: Tables<'books'> }) {
  const router = useRouter()
  const { t } = useTranslation()
  const similar = useSimilarBooks(book)
  if (similar.isPending)
    return (
      <View
        accessibilityLabel={t('common.loading')}
        accessibilityState={{ busy: true }}
        aria-busy
        className="flex-row flex-wrap gap-4 px-container pb-6 pt-4"
      >
        {[0, 1, 2].map((index) => (
          <View
            key={index}
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            className="w-[30%] gap-2"
          >
            <Skeleton width={88} height={132} radius={6} />
            <Skeleton width="85%" height={16} />
            <Skeleton width="60%" height={14} />
          </View>
        ))}
      </View>
    )
  if (similar.isError)
    return (
      <View className="gap-3 px-container py-6">
        <Text
          accessibilityRole="alert"
          className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
        >
          {t('common.error')}
        </Text>
        <Pressable
          onPress={() => {
            void similar.refetch()
          }}
          accessibilityRole="button"
          className="min-h-12 items-center justify-center self-start rounded-md bg-sr px-4 active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Text className="font-body-sb text-sm text-accent-text">
            {t('common.retry')}
          </Text>
        </Pressable>
      </View>
    )
  if (!similar.data.length)
    return (
      <Text className="px-container py-6 font-body text-sm text-t2">
        {t('book.noSimilar')}
      </Text>
    )
  return (
    <View className="flex-row flex-wrap gap-3 px-container pb-6 pt-4">
      {similar.data?.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          className="w-[30%] rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          onPress={() =>
            router.push({ pathname: '/book/[id]', params: { id: item.id } })
          }
        >
          <BookCover book={item} width={88} height={132} />
          <Text
            numberOfLines={2}
            className="mt-2 font-display text-sm text-text"
          >
            {item.title}
          </Text>
          <Text numberOfLines={1} className="font-body text-sm text-t2">
            {item.authors?.[0]}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
