import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { BookCover } from '~/components/ui/BookCover'
import type { ListRow } from '~/features/lists/list.queries'
import { ProfileSectionHeading } from './ProfileSection'

interface Props {
  lists: ListRow[]
  onPress: (list: ListRow) => void
  onManage?: () => void
}

// Presenta las listas destacadas en una estantería horizontal sobria con foco accesible.
export function FeaturedLists({ lists, onPress, onManage }: Props) {
  const { t } = useTranslation()
  const featured = lists.filter((list) => list.is_featured)
  if (!featured.length) return null

  return (
    <View className="border-b border-border-subtle py-6">
      <View className="px-container">
        <ProfileSectionHeading
          title={t('profile.featured')}
          action={t('profile.manage')}
          onAction={onManage}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          gap: 14,
          paddingVertical: 2
        }}
      >
        {featured.map((list) => (
          <Pressable
            key={list.id}
            onPress={() => onPress(list)}
            accessibilityRole="button"
            accessibilityLabel={
              list.name +
              ', ' +
              t('lists.booksCount', { count: list.books_count ?? 0 })
            }
            className="w-56 gap-3 rounded-md border border-border-subtle bg-surface p-4 hover:bg-sr/50 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <View className="min-h-[84px] flex-row items-end gap-2" aria-hidden>
              {list.preview_books
                .filter(Boolean)
                .slice(0, 3)
                .map((book) => (
                  <BookCover key={book.id} book={book} width={54} height={80} />
                ))}
              {!list.preview_books.length ? (
                <Text className="font-body text-xs text-t2">
                  {t('lists.emptyList')}
                </Text>
              ) : null}
            </View>
            <View className="gap-1">
              <Text
                className="font-display-sb text-base leading-5 text-text"
                numberOfLines={2}
              >
                {list.name}
              </Text>
              <Text className="font-body text-xs tabular-nums text-t2">
                {t('lists.booksCount', { count: list.books_count ?? 0 })}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}
