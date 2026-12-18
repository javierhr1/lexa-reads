import { useRouter } from 'expo-router'
import { ChevronRight } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { BookCover } from '~/components/ui/BookCover'
import type { LibraryRow } from '~/features/library/library.queries'
import { cn } from '~/lib/utils'
import { useColors } from '~/theme/colors'
import { ProfileEmptyState, ProfileSectionHeading } from './ProfileSection'

interface Props {
  books: LibraryRow[]
  onDiscover?: () => void
}

// Abre la ficha con el identificador del catálogo y muestra el avance con separadores editoriales.
export function CurrentlyReading({ books, onDiscover }: Props) {
  const c = useColors()
  const router = useRouter()
  const { t } = useTranslation()
  const availableBooks = books.filter((row) => row.books)
  if (!availableBooks.length && !onDiscover) return null

  return (
    <View className="mx-container border-b border-border-subtle py-6">
      <ProfileSectionHeading title={t('profile.currentlyReading')} />
      {!availableBooks.length ? (
        <ProfileEmptyState
          message={t('profile.readingEmpty')}
          action={t('profile.findBook')}
          onAction={onDiscover}
        />
      ) : (
        <View>
          {availableBooks.map((row, index) => {
            const book = row.books!
            const pages = book.page_count
            const current = Math.max(0, row.current_page ?? 0)
            const pct = pages && pages > 0 ? Math.min(current / pages, 1) : null
            const progress =
              pct !== null
                ? t('profile.pageProgress', {
                    current,
                    total: pages,
                    pct: Math.round(pct * 100)
                  })
                : t('profile.noProgress')
            return (
              <Pressable
                key={row.id}
                onPress={() =>
                  router.push({
                    pathname: '/book/[id]',
                    params: { id: book.id }
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={
                  book.title +
                  '. ' +
                  (book.authors?.join(', ') ?? '') +
                  '. ' +
                  progress
                }
                className={cn(
                  'flex-row gap-4 rounded-md py-4 hover:bg-sr/50 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                  index > 0 && 'border-t border-border-subtle'
                )}
              >
                <BookCover book={book} width={72} height={108} />
                <View className="min-w-0 flex-1 justify-center gap-2">
                  <View className="flex-row items-center gap-2">
                    <Text
                      className="flex-1 font-display-sb text-[17px] leading-[22px] text-text"
                      numberOfLines={2}
                    >
                      {book.title}
                    </Text>
                    <ChevronRight size={18} color={c.t2} strokeWidth={1.6} />
                  </View>
                  {book.authors?.length ? (
                    <Text
                      className="font-body text-xs text-t2"
                      numberOfLines={1}
                    >
                      {book.authors.join(', ')}
                    </Text>
                  ) : null}
                  {pct !== null ? (
                    <View className="h-1.5 overflow-hidden rounded-full bg-sr">
                      <View
                        className="h-full rounded-full bg-accent-solid"
                        style={{ width: `${Math.round(pct * 100)}%` }}
                      />
                    </View>
                  ) : null}
                  <Text
                    className="font-body text-xs text-t2 tabular-nums"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {progress}
                  </Text>
                </View>
              </Pressable>
            )
          })}
        </View>
      )}
    </View>
  )
}
