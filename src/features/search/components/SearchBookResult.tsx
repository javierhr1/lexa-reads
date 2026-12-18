import { BookmarkPlus } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { BookCover } from '~/components/ui/BookCover'
import { hapticTap } from '~/features/auth/utils/haptics'
import { useColors } from '~/theme/colors'
import type { Tables } from '~/types/database'
import { SearchIconButton } from './SearchControls'

// Abre la ficha o el registro de lectura desde dos acciones independientes.
export function SearchBookResult({
  book,
  onOpen,
  onSave
}: {
  book: Tables<'books'>
  onOpen: () => void
  onSave: () => void
}) {
  const { t } = useTranslation()
  const c = useColors()
  const metadata = [
    book.page_count ? t('book.pagesShort', { count: book.page_count }) : null,
    book.genres?.[0]
  ]
    .filter(Boolean)
    .join(' · ')

  // Confirma la pulsación antes de abrir los controles de guardado.
  function save() {
    void hapticTap()
    onSave()
  }

  return (
    <View className="mb-3 flex-row items-center gap-2 rounded-[14px] border border-border-subtle bg-surface p-3.5">
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t('search.openBook', { title: book.title })}
        className="min-w-0 flex-1 flex-row items-center gap-3 rounded-[6px] active:opacity-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <View
          className="rounded-[6px]"
          style={{ boxShadow: '0 2px 5px rgba(0, 0, 0, 0.16)' }}
        >
          <BookCover book={book} width={60} height={90} />
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text
            className="font-display-sb text-[16.5px] leading-[21px] text-text"
            numberOfLines={2}
          >
            {book.title}
          </Text>
          <Text className="font-body text-[13.5px] text-t2" numberOfLines={2}>
            {book.authors?.join(', ') || t('book.unknownAuthor')}
          </Text>
          {metadata && (
            <Text
              className="font-body text-[12px] tabular-nums text-t2"
              numberOfLines={1}
            >
              {metadata}
            </Text>
          )}
        </View>
      </Pressable>
      <SearchIconButton
        label={t('search.manageBook', { title: book.title })}
        onPress={save}
      >
        <BookmarkPlus size={20} color={c.accentText} aria-hidden />
      </SearchIconButton>
    </View>
  )
}
