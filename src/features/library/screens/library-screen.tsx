import { AppHeader } from '~/components/AppHeader'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FlashList } from '@shopify/flash-list'
import { Button } from '~/components/ui/Button'
import { StateView } from '~/components/ui/StateView'
import { SearchBar } from '~/features/search/components/SearchBar'
import { hapticSelection } from '~/features/auth/utils/haptics'
import { BookReadingSheet } from '~/features/book/components/BookReadingSheet'
import { LibraryItem } from '../components/LibraryItem'
import { LibrarySkeleton } from '../components/LibrarySkeleton'
import { LibraryTabs } from '../components/LibraryTabs'
import { useLibraryPages, useLibrarySummary } from '../hooks/useLibrary'
import type { LibraryFilters } from '../library.queries'
import { ErrorState } from '~/components/ui/ErrorState'
import { useDebounce } from '~/lib/useDebounce'
import { type BookStatus } from '~/lib/book-status'
import { useColors } from '~/theme/colors'
import { cn } from '~/lib/utils'
import type { Tables } from '~/types/database'

// Filtra en el servidor y muestra páginas sin bloquear la edición compartida de cada libro.
export default function LibraryScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { t } = useTranslation()
  const colors = useColors()
  const { width } = useWindowDimensions()
  // Calcula la cuadrícula con el espacio que queda al lado del sidebar.
  const effectiveWidth = width >= 1024 ? width - 244 : width
  const contentWidth = Math.min(effectiveWidth, 960)
  const columns = contentWidth < 600 ? 2 : contentWidth < 840 ? 3 : 4
  const itemWidth = Math.floor((contentWidth - 24) / columns) - 16
  const [activeTab, setActiveTab] = useState<BookStatus>('reading')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim(), 350)
  const [rating, setRating] = useState<LibraryFilters['rating']>('all')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [selectedBook, setSelectedBook] = useState<Tables<'books'> | null>(null)
  const summary = useLibrarySummary()
  const counts = { reading: 0, read: 0, want_to_read: 0, abandoned: 0 }
  for (const row of summary.data ?? []) counts[row.status] = row.total
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  const tags = summary.data?.find((row) => row.status === activeTab)?.tags ?? []
  const filters = {
    status: activeTab,
    search: debouncedSearch,
    rating,
    tag: selectedTag
  }
  const query = useLibraryPages(filters)
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const filtered = !!search.trim() || rating !== 'all' || selectedTag !== null
  const searching = search.trim() !== debouncedSearch
  const listKey = JSON.stringify([
    activeTab,
    debouncedSearch,
    rating,
    selectedTag,
    columns
  ])

  // Cambia de estantería sin conservar una etiqueta que podría no existir en ella.
  function changeTab(status: BookStatus) {
    setActiveTab(status)
    setSelectedTag(null)
  }

  // Quita los filtros secundarios y conserva el estado de lectura seleccionado.
  function clearFilters() {
    setSearch('')
    setRating('all')
    setSelectedTag(null)
  }

  // Evita peticiones solapadas; los fallos se reintentan desde la acción explícita del pie.
  function loadMore() {
    if (query.hasNextPage && !query.isFetching && !query.isFetchNextPageError)
      void query.fetchNextPage()
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <AppHeader />
      <View className="w-full max-w-[960px] flex-1 self-center">
        <View className="gap-3 px-container pt-4">
          <View>
            <Text
              accessibilityRole="header"
              className="font-display-sb text-[30px] leading-[36px] tracking-[-0.02em] text-text"
            >
              {t('library.title')}
            </Text>
            {summary.data && (
              <Text className="font-body text-[13.5px] tabular-nums text-t2">
                {t('lists.booksCount', { count: total })}
              </Text>
            )}
          </View>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            maxLength={120}
            placeholder={t('library.searchPlaceholder')}
            clearLabel={t('library.clearSearch')}
          />
          <LibraryTabs
            activeTab={activeTab}
            countByStatus={summary.data ? counts : undefined}
            onTabChange={changeTab}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 8
          }}
        >
          {(['all', 'rated', 'unrated'] as const).map((value) => (
            <Pressable
              key={value}
              onPress={() => {
                if (rating !== value) void hapticSelection()
                setRating(value)
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: rating === value }}
              className={cn(
                'min-h-11 justify-center rounded-full border px-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                rating === value
                  ? 'border-accent bg-sr'
                  : 'border-control-border bg-surface hover:bg-sh'
              )}
            >
              <Text
                className={cn(
                  'text-[13.5px]',
                  rating === value
                    ? 'font-body-sb text-accent-text'
                    : 'font-body-md text-text'
                )}
              >
                {t(`library.rating.${value}`)}
              </Text>
            </Pressable>
          ))}
          {tags.map((tag) => (
            <Pressable
              key={tag}
              onPress={() => {
                void hapticSelection()
                setSelectedTag(selectedTag === tag ? null : tag)
              }}
              accessibilityRole="button"
              accessibilityLabel={t('library.filterByTag', { tag })}
              accessibilityState={{ selected: selectedTag === tag }}
              className={cn(
                'min-h-11 justify-center rounded-full border px-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                selectedTag === tag
                  ? 'border-accent bg-sr'
                  : 'border-control-border bg-surface hover:bg-sh'
              )}
            >
              <Text
                className={cn(
                  'text-[13.5px]',
                  selectedTag === tag
                    ? 'font-body-sb text-accent-text'
                    : 'font-body-md text-text'
                )}
              >
                {tag}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        {summary.isError && (
          <View className="mx-container mb-2 flex-row flex-wrap items-center gap-2 rounded-md bg-error-bg px-3">
            <Text
              accessibilityRole="alert"
              className="min-w-0 flex-1 py-2 font-body text-[13.5px] text-error"
            >
              {t('library.summaryError')}
            </Text>
            <Button
              label={t('common.retry')}
              onPress={() => void summary.refetch()}
              variant="destructive"
            />
          </View>
        )}
        <View className="px-container pb-3 flex-row items-center justify-between gap-2">
          <Text className="font-body text-xs text-t2">
            {t('library.recentFirst')}
          </Text>
          {filtered && (
            <Pressable
              onPress={clearFilters}
              accessibilityRole="button"
              className="min-h-12 justify-center rounded-md px-2 hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Text className="font-body-sb text-[13.5px] text-accent-text">
                {t('library.clearFilters')}
              </Text>
            </Pressable>
          )}
        </View>
        {query.isRefetchError && (
          <Pressable
            onPress={() => void query.refetch()}
            accessibilityRole="button"
            className="mx-container mb-2 min-h-12 justify-center rounded-md bg-error-bg px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Text
              accessibilityRole="alert"
              className="font-body text-[13.5px] text-error"
            >
              {t('library.refreshError')}
            </Text>
          </Pressable>
        )}
        {query.isPending || searching ? (
          <LibrarySkeleton itemWidth={itemWidth} columns={columns} />
        ) : query.isError && !query.data ? (
          <ErrorState onRetry={() => void query.refetch()} />
        ) : (
          <FlashList
            key={listKey}
            data={items}
            numColumns={columns}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 96 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onEndReached={loadMore}
            onEndReachedThreshold={0.35}
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => void query.refetch()}
            renderItem={({ item }) => (
              <LibraryItem
                item={item}
                itemWidth={itemWidth}
                onPress={() => item.books && setSelectedBook(item.books)}
              />
            )}
            ListEmptyComponent={
              <StateView
                title={t(
                  filtered
                    ? 'library.noMatches'
                    : `library.emptyTitle.${activeTab}`
                )}
                message={t(
                  filtered
                    ? 'library.noMatchesHint'
                    : `library.emptyHint.${activeTab}`
                )}
                action={{
                  label: t(
                    filtered ? 'library.clearFilters' : 'library.searchBooks'
                  ),
                  onPress: filtered
                    ? clearFilters
                    : () => router.navigate('/(tabs)/search')
                }}
              />
            }
            ListFooterComponent={
              items.length > 0 ? (
                <View className="items-center gap-2 py-6">
                  {query.isFetchingNextPage ? (
                    <>
                      <ActivityIndicator color={colors.text} />
                      <Text
                        accessibilityLiveRegion="polite"
                        className="font-body text-xs text-t2"
                      >
                        {t('library.loadingMore')}
                      </Text>
                    </>
                  ) : query.isFetchNextPageError ? (
                    <View className="gap-2 rounded-md bg-error-bg p-3">
                      <Text
                        accessibilityRole="alert"
                        className="font-body text-[13.5px] text-error"
                      >
                        {t('library.moreError')}
                      </Text>
                      <Button
                        label={t('common.retry')}
                        onPress={() => void query.fetchNextPage()}
                        variant="destructive"
                      />
                    </View>
                  ) : query.hasNextPage ? (
                    <Button
                      label={t('library.loadMore')}
                      onPress={loadMore}
                      variant="secondary"
                    />
                  ) : (
                    <Text className="font-body text-xs text-t2">
                      {t('library.endOfShelf', { count: items.length })}
                    </Text>
                  )}
                </View>
              ) : null
            }
          />
        )}
      </View>
      {selectedBook && (
        <BookReadingSheet
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
        />
      )}
    </View>
  )
}
