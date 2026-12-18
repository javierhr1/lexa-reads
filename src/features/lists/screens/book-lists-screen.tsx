import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { BookOpen, Check, Globe, Lock, Plus } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BookCover } from '~/components/ui/BookCover'
import { Button } from '~/components/ui/Button'
import { ErrorState } from '~/components/ui/ErrorState'
import { StateView } from '~/components/ui/StateView'
import { hapticSelection, hapticTap } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'
import { useAuthStore } from '~/stores/auth.store'
import { useColors } from '~/theme/colors'
import {
  ListHeader,
  ListLoading,
  ROW_COVER_SHADOW_STYLE
} from '../components/ListControls'
import { useAddBookToList } from '../hooks/useAddBookToList'
import { useRemoveBookFromList } from '../hooks/useRemoveBookFromList'
import { useUserLists } from '../hooks/useUserLists'
import { bookListsQueryOptions, type ListRow } from '../list.queries'

// Muestra la pertenencia guardada, permite alternarla con feedback claro y conserva el libro al crear una lista.
export default function BookListsScreen() {
  const { bookId = '', bookTitle = '' } = useLocalSearchParams<{
    bookId?: string
    bookTitle?: string
  }>()
  const uid = useAuthStore((s) => s.user?.id ?? '')
  const router = useRouter()
  const { t } = useTranslation()
  const c = useColors()
  const insets = useSafeAreaInsets()
  const lists = useUserLists()
  const membership = useQuery({
    ...bookListsQueryOptions(uid, bookId),
    staleTime: 0
  })
  const add = useAddBookToList()
  const remove = useRemoveBookFromList()
  const busy = add.isPending || remove.isPending

  // Alterna la relación real; un fallo conserva la selección y permite repetir la operación.
  function toggle(list: ListRow) {
    if (busy) return
    void hapticSelection()
    add.reset()
    remove.reset()
    const current = membership.data?.find((item) => item.list_id === list.id)
    if (current) remove.mutate(current.id)
    else add.mutate({ listId: list.id, bookId })
  }

  // Abre el editor de nueva lista conservando el libro seleccionado.
  function openNewList() {
    void hapticTap()
    router.push({
      pathname: '/list/new',
      params: { bookId, bookTitle }
    })
  }

  // Regresa al origen tras finalizar la selección de listas.
  function finishSelection() {
    void hapticTap()
    if (router.canGoBack()) router.back()
    else router.replace('/profile')
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <ListHeader title={t('lists.addToList')} maxWidthClass="max-w-[640px]" />
      <View className="w-full max-w-[640px] flex-1 self-center">
        {!bookId ? (
          <ErrorState message={t('lists.missingBook')} />
        ) : lists.isPending || membership.isPending ? (
          <ListLoading variant="selector" />
        ) : lists.isError || membership.isError ? (
          <ErrorState
            onRetry={() => {
              void lists.refetch()
              void membership.refetch()
            }}
          />
        ) : (
          <FlashList
            data={lists.data ?? []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: insets.bottom + 36
            }}
            ListHeaderComponent={
              <View className="gap-4 pt-6 pb-3">
                <View className="flex-row items-start gap-3.5 rounded-card border border-border-subtle bg-sr p-4">
                  <View
                    className="mt-0.5 h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface"
                    aria-hidden
                  >
                    <BookOpen
                      size={18}
                      color={c.accent}
                      strokeWidth={1.7}
                      aria-hidden
                    />
                  </View>
                  <View className="min-w-0 flex-1 gap-1">
                    {!!bookTitle && (
                      <Text
                        accessibilityRole="header"
                        className="font-display-sb text-[20px] leading-[25px] text-text"
                      >
                        {bookTitle}
                      </Text>
                    )}
                    <Text className="font-body text-[13.5px] leading-[19px] text-t2">
                      {t('lists.selectorHint')}
                    </Text>
                  </View>
                </View>

                <Button
                  label={t('lists.newTitle')}
                  variant="secondary"
                  disabled={busy}
                  icon={<Plus size={18} color={c.text} aria-hidden />}
                  onPress={openNewList}
                />

                {(add.isError || remove.isError) && (
                  <Text
                    accessibilityRole="alert"
                    className="rounded-md bg-error-bg px-3.5 py-2.5 font-body text-[13.5px] text-error"
                  >
                    {t('lists.selectionError')}
                  </Text>
                )}
              </View>
            }
            renderItem={({ item }) => {
              const relation = membership.data?.find(
                (row) => row.list_id === item.id
              )
              const cover = item.preview_books[0]
              const checked = !!relation
              const pending =
                (add.isPending && add.variables?.listId === item.id) ||
                (remove.isPending && remove.variables === relation?.id)
              return (
                <Pressable
                  accessibilityRole="checkbox"
                  aria-checked={checked}
                  accessibilityLabel={item.name}
                  accessibilityState={{
                    checked,
                    disabled: busy,
                    busy: pending
                  }}
                  disabled={busy}
                  onPress={() => toggle(item)}
                  className="min-h-[68px] flex-row items-center gap-3.5 border-b border-border-subtle px-1 py-3.5 active:bg-sr/60 hover:bg-sr/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {cover ? (
                    <View
                      className="rounded-[5px]"
                      style={ROW_COVER_SHADOW_STYLE}
                    >
                      <BookCover book={cover} width={40} height={60} />
                    </View>
                  ) : (
                    <View
                      className="h-[60px] w-10 shrink-0 items-center justify-center rounded-[5px] border border-border-subtle bg-sr"
                      aria-hidden
                    >
                      <BookOpen size={18} color={c.t3} strokeWidth={1.6} />
                    </View>
                  )}
                  <View className="min-w-0 flex-1 gap-1">
                    <Text
                      className="font-display-sb text-[17px] leading-[22px] text-text"
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                    <View className="flex-row items-center gap-1.5">
                      {item.visibility === 'private' ? (
                        <Lock size={13} color={c.t3} aria-hidden />
                      ) : (
                        <Globe size={13} color={c.t3} aria-hidden />
                      )}
                      <Text className="font-body text-[13px] tabular-nums text-t2">
                        {t('lists.booksCount', { count: item.books_count })} ·{' '}
                        {t('lists.' + item.visibility)}
                      </Text>
                    </View>
                  </View>
                  <View
                    className={cn(
                      'h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border-2',
                      checked
                        ? 'border-accent-solid bg-accent-solid'
                        : 'border-control-border bg-surface'
                    )}
                    aria-hidden
                  >
                    {pending ? (
                      <ActivityIndicator
                        size="small"
                        color={checked ? c.onAccent : c.accent}
                      />
                    ) : checked ? (
                      <Check size={14} color={c.onAccent} strokeWidth={2.8} />
                    ) : null}
                  </View>
                </Pressable>
              )
            }}
            ListEmptyComponent={
              <View className="pt-2">
                <StateView
                  kind="empty"
                  title={t('lists.noLists')}
                  message={t('profile.listsEmpty')}
                />
              </View>
            }
            ListFooterComponent={
              <View className="pt-6">
                <Button
                  label={t('common.done')}
                  variant="primary"
                  disabled={busy}
                  onPress={finishSelection}
                />
              </View>
            }
          />
        )}
      </View>
    </View>
  )
}
