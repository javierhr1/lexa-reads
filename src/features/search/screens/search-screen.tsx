import { AppHeader } from '~/components/AppHeader'
import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { Plus, ScanLine, SlidersHorizontal } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Keyboard, Platform, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ListSkeleton } from '~/components/ui/ListSkeleton'
import { SearchBookResult } from '~/features/search/components/SearchBookResult'
import {
  emptyCatalogFilters,
  type CatalogFilters
} from '~/features/book/catalog.queries'
import { BookReadingSheet } from '~/features/book/components/BookReadingSheet'
import { SearchBar } from '~/features/search/components/SearchBar'
import { useCatalogBooks } from '~/features/book/hooks/useCatalogBooks'
import { useTrendingBooks } from '~/features/book/hooks/useTrendingBooks'
import {
  SearchAction,
  SearchTabs,
  type SearchTab
} from '~/features/search/components/SearchControls'
import { SearchFeedback } from '~/features/search/components/SearchFeedback'
import { CatalogFilterSheet } from '~/features/search/components/CatalogFilterSheet'
import { UserCard } from '~/features/user/components/UserCard'
import { useSearchUsers } from '~/features/user/hooks/useSearchUsers'
import type { SearchUser } from '~/features/user/user.queries'
import { useDebounce } from '~/lib/useDebounce'
import { useColors } from '~/theme/colors'
import type { Tables } from '~/types/database'
import { isIsbn13, normalizeIsbn13 } from '~/features/book/isbn'

type Item =
  { kind: 'book'; value: Tables<'books'> } | { kind: 'user'; value: SearchUser }

// Da prioridad a los libros y combina el texto con los filtros del catálogo.
export default function SearchScreen() {
  const router = useRouter()
  const { query: initialQuery } = useLocalSearchParams<{ query?: string }>()
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const c = useColors()
  const [tab, setTab] = useState<SearchTab>('books')
  const [query, setQuery] = useState(initialQuery ?? '')
  const [searchFocused, setSearchFocused] = useState(false)
  const [filters, setFilters] =
    useState<Omit<CatalogFilters, 'search'>>(emptyCatalogFilters)
  const [filterOpen, setFilterOpen] = useState(false)
  const [quickPeekBook, setQuickPeekBook] = useState<Tables<'books'> | null>(
    null
  )
  const trimmed = query.trim()
  const isbn13 = isIsbn13(trimmed) ? normalizeIsbn13(trimmed) : null
  const debounced = useDebounce(trimmed, 350)
  const waiting = !!trimmed && trimmed !== debounced
  const activeFilters =
    filters.genres.length +
    filters.tags.length +
    Number(!!filters.yearFrom || !!filters.yearTo)
  const discover = !trimmed && activeFilters === 0
  const filteredBooks = tab === 'books' && activeFilters > 0
  const missingIsbn = tab === 'books' && !!isbn13 && !filteredBooks
  const catalog = useCatalogBooks(
    {
      search: debounced,
      ...filters
    },
    tab === 'books' && !discover && !waiting
  )
  const trending = useTrendingBooks()
  const users = useSearchUsers(
    tab === 'users' ? debounced.replace(/^@/, '') : ''
  )
  const books = discover
    ? (trending.data?.books ?? [])
    : (catalog.data?.pages.flatMap((page) => page.items) ?? [])
  const readers = users.data ?? []
  const source = tab === 'books' ? (discover ? trending : catalog) : users
  const items: Item[] = waiting
    ? []
    : tab === 'books'
      ? books.map((value) => ({ kind: 'book', value }))
      : readers.map((value) => ({ kind: 'user', value }))

  // Abre la ficha a partir del identificador estable de Lexa.
  function openBook(book: Tables<'books'>) {
    Keyboard.dismiss()
    router.push({ pathname: '/book/[id]', params: { id: book.id } })
  }

  // Lleva el ISBN no encontrado al alta para evitar que el lector vuelva a escribirlo.
  function openBookCreation() {
    router.push({
      pathname: '/book/create',
      params: isbn13 ? { isbn: isbn13 } : { title: trimmed }
    })
  }

  // Abre la cámara para completar la búsqueda a partir del código ISBN del libro.
  function openIsbnScanner() {
    Keyboard.dismiss()
    router.push('/book/scan-isbn')
  }

  // Abre los filtros sin mantener el teclado sobre la hoja.
  function openFilters() {
    Keyboard.dismiss()
    setFilterOpen(true)
  }

  // Recupera la búsqueda de catálogo con la consulta actual.
  function clearFilters() {
    setFilters(emptyCatalogFilters)
  }

  // Muestra el resultado correspondiente al alcance de búsqueda.
  function renderItem({ item }: { item: Item }) {
    return item.kind === 'book' ? (
      <SearchBookResult
        book={item.value}
        onOpen={() => openBook(item.value)}
        onSave={() => setQuickPeekBook(item.value)}
      />
    ) : (
      <UserCard user={item.value} />
    )
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <AppHeader />
      <View className="w-full max-w-3xl flex-1 self-center">
        <View className="z-10 gap-2.5 px-container pb-3 pt-3">
          <Text
            accessibilityRole="header"
            className="font-display-sb text-[30px] leading-[36px] tracking-[-0.02em] text-text"
          >
            {t('search.title')}
          </Text>
          <View className="group relative z-10">
            <SearchBar
              value={query}
              onChangeText={setQuery}
              onFocusChange={setSearchFocused}
              clearLabel={t('search.clear')}
              placeholder={t(
                tab === 'books'
                  ? 'book.searchPlaceholder'
                  : 'search.readersPlaceholder'
              )}
            />
            {tab === 'books' &&
              (Platform.OS === 'web' || searchFocused) &&
              trimmed &&
              !waiting &&
              books.length > 0 && (
                <View
                  className="absolute inset-x-0 top-full mt-2 rounded-[14px] border border-border-subtle bg-surface p-2 web:hidden web:group-focus-within:flex"
                  style={{ boxShadow: '0 5px 18px rgba(0, 0, 0, 0.14)' }}
                >
                  <Text
                    accessibilityRole="header"
                    className="px-2 py-1 font-body-sb text-sm text-t2"
                  >
                    {t('search.quickMatches')}
                  </Text>
                  {books.slice(0, 4).map((book) => (
                    <Pressable
                      key={book.id}
                      onPress={() => openBook(book)}
                      accessibilityRole="button"
                      accessibilityLabel={t('search.openBook', {
                        title: book.title
                      })}
                      className="min-h-12 justify-center rounded-md px-2 py-1 hover:bg-sr active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <Text
                        numberOfLines={1}
                        className="font-body-sb text-sm text-text"
                      >
                        {book.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="font-body text-[13.5px] text-t2"
                      >
                        {book.authors?.join(', ')}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
          </View>
          <View className="gap-2 lg:flex-row lg:items-center lg:justify-between">
            <View className="lg:min-w-[210px]">
              <SearchTabs active={tab} onChange={setTab} />
            </View>
            {tab === 'books' && (
              <View className="flex-row flex-wrap items-center gap-1.5 sm:gap-2">
                <SearchAction
                  label={
                    activeFilters
                      ? `${t('search.filters')} · ${activeFilters}`
                      : t('search.filters')
                  }
                  onPress={openFilters}
                  selected={filteredBooks}
                  icon={
                    <SlidersHorizontal
                      size={15}
                      color={filteredBooks ? c.accentText : c.t2}
                      aria-hidden
                    />
                  }
                />
                <SearchAction
                  label={t('search.scanIsbn')}
                  onPress={openIsbnScanner}
                  icon={<ScanLine size={15} color={c.t2} aria-hidden />}
                />
                <SearchAction
                  label={t('search.addBook')}
                  onPress={openBookCreation}
                  icon={<Plus size={15} color={c.t2} aria-hidden />}
                />
              </View>
            )}
          </View>
        </View>
        <FlashList<Item>
          data={items}
          renderItem={renderItem}
          keyExtractor={(item) => item.kind + item.value.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          ListHeaderComponent={
            items.length > 0 ? (
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                className={
                  discover && tab === 'books'
                    ? 'mb-2 font-display-sb text-[21px] text-text'
                    : 'mb-2 font-body text-sm tabular-nums text-t2'
                }
              >
                {tab === 'books'
                  ? t(discover ? 'search.inLexaNow' : 'search.booksLoaded', {
                      count: books.length
                    })
                  : t('search.usersCount', { count: readers.length })}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            waiting || source.isLoading ? (
              <ListSkeleton />
            ) : source.isError ? (
              <SearchFeedback
                kind="error"
                title={t('search.loadError')}
                message={t('search.loadErrorHint')}
                action={t('common.retry')}
                onAction={() => {
                  void source.refetch()
                }}
              />
            ) : filteredBooks ? (
              <SearchFeedback
                title={t('library.noMatches')}
                message={t('library.noMatchesHint')}
                action={t('search.clearFilters')}
                onAction={clearFilters}
              />
            ) : (
              <SearchFeedback
                title={t(
                  missingIsbn
                    ? 'search.isbnNotFound'
                    : tab === 'books'
                      ? 'search.discoveryEmpty'
                      : 'search.noReaders'
                )}
                message={t(
                  missingIsbn
                    ? 'search.isbnNotFoundHint'
                    : tab === 'users'
                      ? 'search.noReadersHint'
                      : discover
                        ? 'search.addBookHint'
                        : 'search.noBooksHint'
                )}
                action={
                  tab === 'books'
                    ? t(
                        missingIsbn
                          ? 'search.addBookWithIsbn'
                          : 'search.addBook'
                      )
                    : undefined
                }
                onAction={tab === 'books' ? openBookCreation : undefined}
                primary={missingIsbn}
              />
            )
          }
          ListFooterComponent={
            tab === 'books' && items.length > 0 && !waiting ? (
              <View className="gap-3 pb-6">
                {catalog.isFetchNextPageError && (
                  <SearchAction
                    label={t('common.retry')}
                    onPress={() => {
                      void catalog.fetchNextPage()
                    }}
                  />
                )}
                {!discover &&
                  catalog.hasNextPage &&
                  !catalog.isFetchNextPageError && (
                    <SearchAction
                      label={t('search.loadMore')}
                      disabled={catalog.isFetchingNextPage}
                      onPress={() => {
                        void catalog.fetchNextPage()
                      }}
                    />
                  )}
              </View>
            ) : null
          }
        />
      </View>
      {quickPeekBook && (
        <BookReadingSheet
          book={quickPeekBook}
          onClose={() => setQuickPeekBook(null)}
          showSynopsis={false}
        />
      )}
      {filterOpen && (
        <CatalogFilterSheet
          value={filters}
          onApply={(next) => {
            setFilters(next)
            setFilterOpen(false)
          }}
          onClose={() => setFilterOpen(false)}
        />
      )}
    </View>
  )
}
