import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View
} from 'react-native'
import { FlashList } from '@shopify/flash-list'
import {
  BookOpen,
  BookmarkPlus,
  Check,
  Globe,
  Heart,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BookCover } from '~/components/ui/BookCover'
import { Button } from '~/components/ui/Button'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { ErrorState } from '~/components/ui/ErrorState'
import { StateView } from '~/components/ui/StateView'
import { hapticTap } from '~/features/auth/utils/haptics'
import { BookReadingSheet } from '~/features/book/components/BookReadingSheet'
import { useSearchBooks } from '~/features/book/hooks/useSearchBook'
import { useDebounce } from '~/lib/useDebounce'
import { cn } from '~/lib/utils'
import { useAuthStore } from '~/stores/auth.store'
import { useColors } from '~/theme/colors'
import type { Tables } from '~/types'
import { useAddBookToList } from '../hooks/useAddBookToList'
import { useDeleteList } from '../hooks/useDeleteList'
import { useList } from '../hooks/useList'
import { useRemoveBookFromList } from '../hooks/useRemoveBookFromList'
import { useToggleListLike } from '../hooks/useToggleListLike'
import {
  COVER_SHADOW_STYLE,
  ListHeader,
  ListLoading,
  ROW_COVER_SHADOW_STYLE
} from '../components/ListControls'
import type { ListBookItem } from '../list.queries'

// Presenta la antología con cabecera editorial, índice numerado y buscador inline para el dueño.
export default function ListDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const router = useRouter()
  const { t } = useTranslation()
  const c = useColors()
  const insets = useSafeAreaInsets()
  const uid = useAuthStore((s) => s.user?.id)
  const query = useList(slug ?? '')
  const list = query.data
  const owner = !!list && list.user_id === uid
  const [searching, setSearching] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [text, setText] = useState('')
  const term = useDebounce(text.trim(), 350)
  const search = useSearchBooks(searching && owner ? term : '')
  const add = useAddBookToList()
  const remove = useRemoveBookFromList(slug)
  const del = useDeleteList()
  const [removeItem, setRemoveItem] = useState<ListBookItem | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<Tables<'books'> | null>(null)
  const like = useToggleListLike(
    list?.id ?? '',
    list?.liked ?? false,
    list?.likes_count ?? 0
  )
  const [addedTitle, setAddedTitle] = useState('')
  const membership = new Set(list?.items.map((i) => i.book.id) ?? [])
  const busy = add.isPending || remove.isPending || del.isPending

  // Añade una edición persistida; el contador y la portada vuelven del servidor.
  function addBook(book: Tables<'books'>) {
    if (!list || busy || membership.has(book.id)) return
    void hapticTap()
    add.reset()
    setAddedTitle('')
    add.mutate(
      { listId: list.id, bookId: book.id },
      { onSuccess: () => setAddedTitle(book.title) }
    )
  }

  // Cierra la búsqueda inline y conserva los libros añadidos en la colección.
  function closeSearch() {
    void hapticTap()
    setSearching(false)
    setSearchFocused(false)
    setText('')
    setAddedTitle('')
    add.reset()
  }

  // Abre el buscador inline para añadir nuevos títulos a la colección.
  function openSearch() {
    void hapticTap()
    setSearching(true)
  }

  const hidden = !owner && query.isFetching
  const rows = searching
    ? term.length >= 1 && text.trim() === term
      ? (search.data ?? [])
      : []
    : (list?.items.map((i) => i.book) ?? [])
  const showcase = list?.items.slice(0, 3) ?? []

  // Construye las acciones de la barra superior según si el lector es dueño o visitante.
  const headerActions =
    list && !query.isPending && !hidden ? (
      owner ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('lists.editTitle')}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => {
              void hapticTap()
              router.push({
                pathname: '/list/edit/[slug]',
                params: { slug }
              })
            }}
            className={cn(
              'h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-sr hover:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
              busy && 'opacity-50'
            )}
          >
            <Pencil size={18} color={c.text} strokeWidth={1.8} aria-hidden />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('lists.deleteList')}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => {
              void hapticTap()
              del.reset()
              setDeleteOpen(true)
            }}
            className={cn(
              'h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-error-bg hover:bg-error-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
              busy && 'opacity-50'
            )}
          >
            <Trash2 size={18} color={c.t2} strokeWidth={1.8} aria-hidden />
          </Pressable>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(like.liked ? 'lists.unlike' : 'lists.like')}
          accessibilityState={{
            selected: like.liked,
            disabled: like.isPending
          }}
          onPress={() => {
            void hapticTap()
            like.toggle()
          }}
          disabled={like.isPending}
          className={cn(
            'min-h-11 flex-row items-center gap-2 rounded-full border px-3.5 active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
            like.liked
              ? 'border-accent bg-sr'
              : 'border-border-subtle bg-surface hover:bg-sh'
          )}
        >
          <Heart
            size={18}
            color={like.liked ? c.accent : c.text}
            fill={like.liked ? c.accent : 'none'}
            strokeWidth={1.8}
            aria-hidden
          />
          <Text
            className={cn(
              'font-body-sb text-[13.5px] tabular-nums',
              like.liked ? 'text-accent-text' : 'text-text'
            )}
          >
            {like.count}
          </Text>
        </Pressable>
      )
    ) : null

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <ListHeader
        title={t('lists.listFallback')}
        maxWidthClass="max-w-[760px]"
        right={headerActions}
      />
      {query.isPending || hidden ? (
        <ListLoading variant="detail" />
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : !list ? (
        <ErrorState message={t('lists.notFound')} />
      ) : (
        <View className="w-full max-w-[760px] flex-1 self-center">
          <FlashList
            data={rows}
            keyExtractor={(b) => b.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: insets.bottom + 36
            }}
            refreshControl={
              !searching ? (
                <RefreshControl
                  refreshing={query.isRefetching}
                  onRefresh={() => query.refetch()}
                  tintColor={c.text}
                />
              ) : undefined
            }
            ListHeaderComponent={
              <View className="gap-6 pt-6 pb-2">
                {!searching && (
                  <View
                    className="items-center justify-center rounded-card border border-border-subtle bg-sr px-5 py-7"
                    aria-hidden
                  >
                    {showcase.length > 0 ? (
                      <View className="flex-row items-end justify-center gap-4">
                        {showcase.map((entry, idx) => {
                          const featured = showcase.length === 3 && idx === 1
                          const coverWidth = featured
                            ? 88
                            : showcase.length === 3
                              ? 72
                              : 84
                          const coverHeight = coverWidth * 1.5
                          return (
                            <View
                              key={entry.id}
                              className="rounded-[5px]"
                              style={COVER_SHADOW_STYLE}
                            >
                              <BookCover
                                book={entry.book}
                                width={coverWidth}
                                height={coverHeight}
                              />
                            </View>
                          )
                        })}
                      </View>
                    ) : (
                      <View className="h-14 w-14 items-center justify-center rounded-full border border-border-subtle bg-surface">
                        <BookOpen
                          size={24}
                          color={c.accent}
                          strokeWidth={1.6}
                          aria-hidden
                        />
                      </View>
                    )}
                  </View>
                )}

                <View className="gap-2.5">
                  <View className="flex-row flex-wrap items-center gap-1.5">
                    {list.visibility === 'private' ? (
                      <Lock size={14} color={c.t3} aria-hidden />
                    ) : (
                      <Globe size={14} color={c.t3} aria-hidden />
                    )}
                    <Text className="font-body-md text-[13px] tabular-nums text-t2">
                      {t('lists.' + list.visibility)} ·{' '}
                      {t('lists.booksCount', { count: list.books_count })}
                    </Text>
                  </View>

                  <Text
                    accessibilityRole="header"
                    className="font-display-sb text-[28px] leading-[34px] tracking-[-0.02em] text-text md:text-[32px] md:leading-[38px]"
                  >
                    {list.name}
                  </Text>

                  {!!list.description && (
                    <Text className="font-body text-[15px] leading-[22px] text-t2">
                      {list.description}
                    </Text>
                  )}
                </View>

                {searching ? (
                  <View className="gap-3.5 border-b border-border-subtle pb-4">
                    <View className="flex-row flex-wrap items-center justify-between gap-3">
                      <Text
                        accessibilityRole="header"
                        className="font-display-sb text-[20px] leading-[26px] text-text"
                      >
                        {t('lists.findBooks')}
                      </Text>
                      <Button
                        label={t('common.done')}
                        variant="secondary"
                        onPress={closeSearch}
                      />
                    </View>
                    <View
                      className="min-h-12 flex-row items-center gap-2.5 rounded-md border-2 bg-surface pl-3.5"
                      style={{
                        borderColor: searchFocused ? c.accent : c.controlBorder
                      }}
                    >
                      <Search
                        size={18}
                        color={searchFocused ? c.accent : c.t3}
                        aria-hidden
                      />
                      <TextInput
                        accessibilityLabel={t('lists.searchBooks')}
                        value={text}
                        onChangeText={setText}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setSearchFocused(false)}
                        placeholder={t('lists.searchBooks')}
                        placeholderTextColor={c.t3}
                        selectionColor={c.accent}
                        className="min-h-11 min-w-0 flex-1 py-2.5 pr-2 font-body text-base text-text web:outline-none"
                        returnKeyType="search"
                      />
                      {!!text && (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t('lists.clearSearch')}
                          onPress={() => {
                            void hapticTap()
                            setText('')
                          }}
                          className="h-11 w-11 items-center justify-center rounded-md active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <X size={18} color={c.t2} aria-hidden />
                        </Pressable>
                      )}
                    </View>
                    {!!addedTitle && (
                      <Text
                        accessibilityLiveRegion="polite"
                        className="rounded-md bg-success-bg px-3.5 py-2.5 font-body-md text-[13.5px] text-success"
                      >
                        {t('lists.addedBook', { title: addedTitle })}
                      </Text>
                    )}
                    {add.isError && (
                      <Text
                        accessibilityRole="alert"
                        className="rounded-md bg-error-bg px-3.5 py-2.5 font-body text-[13.5px] text-error"
                      >
                        {t('lists.addError')}
                      </Text>
                    )}
                  </View>
                ) : list.items.length > 0 ? (
                  <View className="flex-row flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3 pt-1">
                    <Text
                      accessibilityRole="header"
                      className="font-display-sb text-[20px] leading-[26px] text-text"
                    >
                      {t('lists.booksLabel')}
                    </Text>
                    {owner && (
                      <Button
                        label={t('lists.addBooks')}
                        variant="secondary"
                        icon={<Plus size={17} color={c.text} aria-hidden />}
                        onPress={openSearch}
                      />
                    )}
                  </View>
                ) : null}
              </View>
            }
            renderItem={({ item: book, index }) => {
              const item = list.items.find((i) => i.book.id === book.id)
              const added = membership.has(book.id)

              if (searching) {
                const addingThis =
                  add.isPending && add.variables?.bookId === book.id
                return (
                  <View className="flex-row items-center gap-3.5 border-b border-border-subtle py-3.5">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={book.title}
                      onPress={() =>
                        router.push({
                          pathname: '/book/[id]',
                          params: { id: book.id }
                        })
                      }
                      className="min-w-0 flex-1 flex-row items-center gap-3.5 rounded-md active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <View
                        className="rounded-[5px]"
                        style={ROW_COVER_SHADOW_STYLE}
                      >
                        <BookCover book={book} width={44} height={66} />
                      </View>
                      <View className="min-w-0 flex-1 gap-0.5">
                        <Text
                          className="font-display-sb text-[17px] leading-[22px] text-text"
                          numberOfLines={2}
                        >
                          {book.title}
                        </Text>
                        <Text
                          className="font-body text-[13.5px] leading-[19px] text-t2"
                          numberOfLines={1}
                        >
                          {book.authors?.join(', ')}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t(
                        added ? 'lists.alreadyAdded' : 'lists.addBookNamed',
                        { title: book.title }
                      )}
                      accessibilityState={{
                        disabled: busy || added,
                        busy: addingThis
                      }}
                      disabled={busy || added}
                      onPress={() => addBook(book)}
                      className={cn(
                        'h-11 w-11 shrink-0 items-center justify-center rounded-full border focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                        added
                          ? 'border-accent/40 bg-sr'
                          : 'border-control-border bg-surface active:bg-sh hover:bg-sr'
                      )}
                    >
                      {addingThis ? (
                        <ActivityIndicator size="small" color={c.accent} />
                      ) : added ? (
                        <Check size={19} color={c.accent} aria-hidden />
                      ) : (
                        <Plus size={19} color={c.text} aria-hidden />
                      )}
                    </Pressable>
                  </View>
                )
              }

              return (
                <View className="flex-row items-start gap-3 border-b border-border-subtle py-4">
                  <Text className="w-6 pt-1 font-body-md text-[13px] tabular-nums text-t3">
                    {String(index + 1).padStart(2, '0')}
                  </Text>
                  <View className="min-w-0 flex-1 flex-row items-start gap-3.5">
                    <Pressable
                      accessible={false}
                      tabIndex={-1}
                      onPress={() =>
                        router.push({
                          pathname: '/book/[id]',
                          params: { id: book.id }
                        })
                      }
                      className="shrink-0 rounded-[5px] active:opacity-80"
                      style={ROW_COVER_SHADOW_STYLE}
                    >
                      <BookCover book={book} width={52} height={78} />
                    </Pressable>
                    <View className="min-w-0 flex-1">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={book.title}
                        onPress={() =>
                          router.push({
                            pathname: '/book/[id]',
                            params: { id: book.id }
                          })
                        }
                        className="gap-0.5 rounded-md pt-0.5 active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <Text
                          className="font-display-sb text-[18px] leading-[23px] text-text"
                          numberOfLines={2}
                        >
                          {book.title}
                        </Text>
                        <Text
                          className="font-body text-[13.5px] leading-[19px] text-t2"
                          numberOfLines={1}
                        >
                          {book.authors?.join(', ')}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          t('lists.registerReading') + ': ' + book.title
                        }
                        onPress={() => {
                          void hapticTap()
                          setSelected(book)
                        }}
                        className="-ml-2 min-h-11 flex-row items-center gap-1.5 self-start rounded-md px-2 active:bg-sr hover:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <BookmarkPlus
                          size={15}
                          color={c.accentText}
                          strokeWidth={1.8}
                          aria-hidden
                        />
                        <Text className="font-body-sb text-[13px] text-accent-text">
                          {t('lists.registerReading')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                  {owner && item ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('lists.removeNamed', {
                        title: book.title
                      })}
                      accessibilityState={{ disabled: busy }}
                      disabled={busy}
                      onPress={() => {
                        void hapticTap()
                        remove.reset()
                        setRemoveItem(item)
                      }}
                      className="h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-error-bg hover:bg-error-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <Trash2
                        size={18}
                        color={c.t3}
                        strokeWidth={1.8}
                        aria-hidden
                      />
                    </Pressable>
                  ) : null}
                </View>
              )
            }}
            ListEmptyComponent={
              searching ? (
                term.length < 1 || text.trim() !== term ? (
                  <Text className="py-5 font-body text-[13.5px] text-t2">
                    {t('lists.searchHint')}
                  </Text>
                ) : search.isPending ? (
                  <ListLoading variant="selector" />
                ) : search.isError ? (
                  <View className="py-6">
                    <ErrorState onRetry={() => search.refetch()} />
                  </View>
                ) : (
                  <StateView
                    kind="empty"
                    title={t('common.noResults')}
                    message={t('lists.noResults')}
                  />
                )
              ) : (
                <View className="pt-2">
                  <StateView
                    kind="empty"
                    title={t('lists.emptyList')}
                    message={t(owner ? 'lists.emptyHint' : 'lists.emptyPublic')}
                    action={
                      owner
                        ? {
                            label: t('lists.addBooks'),
                            onPress: openSearch
                          }
                        : undefined
                    }
                  />
                </View>
              )
            }
          />
        </View>
      )}
      {owner && removeItem && (
        <ConfirmDialog
          title={t('lists.removeBook')}
          description={t('lists.removeBookConfirm', {
            title: removeItem.book.title
          })}
          confirmLabel={t('lists.remove')}
          pending={remove.isPending}
          error={remove.isError ? t('lists.removeError') : undefined}
          onClose={() => setRemoveItem(null)}
          onConfirm={() =>
            remove.mutate(removeItem.id, {
              onSuccess: () => setRemoveItem(null)
            })
          }
        />
      )}
      {owner && deleteOpen && list && (
        <ConfirmDialog
          title={t('lists.deleteList')}
          description={t('lists.deleteConfirm', { name: list.name })}
          pending={del.isPending}
          error={del.isError ? t('lists.deleteError') : undefined}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() =>
            del.mutate(list.id, { onSuccess: () => router.replace('/profile') })
          }
        />
      )}
      {selected && (
        <BookReadingSheet book={selected} onClose={() => setSelected(null)} />
      )}
    </View>
  )
}
