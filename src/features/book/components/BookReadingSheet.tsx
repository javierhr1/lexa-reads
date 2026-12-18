import { Button } from '~/components/ui/Button'
import { useIsMutating } from '@tanstack/react-query'
import { useDeleteUserBook } from '~/features/library/hooks/useDeleteUserBook'
import { useUserBook } from '~/features/library/hooks/useUserBook'
import { readingRecordMutationOptions } from '~/features/library/library.queries'
import { useAuthStore } from '~/stores/auth.store'
import { useRouter } from 'expo-router'
import { Info } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { BookCover } from '~/components/ui/BookCover'
import { BottomSheet } from '~/components/ui/BottomSheet'
import { ReadingRecordControls } from '~/features/library/components/ReadingRecordControls'
import { useColors } from '~/theme/colors'
import type { Tables } from '~/types'

// Mantiene una ficha de lectura compartida y evita enlazar a la misma pantalla desde el detalle.
export function BookReadingSheet({
  book,
  onClose,
  showSynopsis = true,
  showBookLink = true
}: {
  book: Tables<'books'>
  onClose: () => void
  showSynopsis?: boolean
  showBookLink?: boolean
}) {
  const router = useRouter()
  const { t } = useTranslation()
  const c = useColors()
  const userId = useAuthStore((state) => state.user?.id ?? '')
  const record = useUserBook(book.id)
  const remove = useDeleteUserBook(book.id)
  const saving =
    useIsMutating({
      mutationKey: readingRecordMutationOptions(userId, book.id).mutationKey
    }) > 0
  const [confirmRemoving, setConfirmRemoving] = useState(false)
  const [showPagesInfo, setShowPagesInfo] = useState(false)

  // Cierra la hoja antes de navegar para no dejar una ventana sobre la siguiente pantalla.
  function openBook() {
    onClose()
    router.push({
      pathname: '/book/[id]',
      params: { id: book.id }
    })
  }

  // Usa el identificador persistido al escribir una reseña desde cualquier entrada.
  function writeReview() {
    onClose()
    router.push(`/review/new?bookId=${book.id}`)
  }

  // Pide confirmar la retirada y conserva el formulario si se cancela.
  function requestRemoval() {
    remove.reset()
    setConfirmRemoving(true)
  }

  return (
    <BottomSheet
      title={t(confirmRemoving ? 'lists.removeBook' : 'reading.title')}
      onClose={confirmRemoving ? () => setConfirmRemoving(false) : onClose}
      busy={saving || remove.isPending}
    >
      <View className={confirmRemoving ? 'hidden' : 'gap-4'}>
        <View className="flex-row items-start gap-4">
          <View
            className="rounded-md"
            style={{
              boxShadow:
                '0 4px 12px rgba(18, 12, 8, 0.18), 0 1px 3px rgba(18, 12, 8, 0.12)'
            }}
          >
            <BookCover book={book} width={72} height={108} />
          </View>
          <View className="min-w-0 flex-1 gap-2">
            <Text className="font-display-sb text-md text-text">
              {book.title}
            </Text>
            <Text className="font-body text-sm text-t2">
              {book.authors?.join(', ') || t('book.unknownAuthor')}
            </Text>
            {!!book.page_count && (
              <Pressable
                onPress={() => setShowPagesInfo(!showPagesInfo)}
                accessibilityRole="button"
                accessibilityLabel={t('book.pagesInfoTitle')}
                accessibilityState={{ expanded: showPagesInfo }}
                aria-expanded={showPagesInfo}
                className="min-h-12 flex-row flex-wrap items-center gap-2 rounded-md active:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Text className="font-body text-sm text-t2">
                  {t('book.pagesLong', { count: book.page_count })}
                </Text>
                <Info size={18} color={c.t2} />
              </Pressable>
            )}
          </View>
        </View>
        {showPagesInfo && (
          <View className="gap-2 rounded-md border border-border-subtle bg-sr p-3">
            <Text className="font-body-sb text-sm text-text">
              {t('book.pagesInfoTitle')}
            </Text>
            <Text className="font-body text-sm text-t2">
              {t('book.pagesInfoBody1')}
            </Text>
            <Text className="font-body text-sm text-t2">
              {t('book.pagesInfoBody2')}
            </Text>
          </View>
        )}
        <ReadingRecordControls bookId={book.id} />
        {showSynopsis && book.description ? (
          <View className="gap-2 border-t border-border-subtle pt-4">
            <Text
              accessibilityRole="header"
              className="font-body-sb text-sm text-text"
            >
              {t('book.synopsis')}
            </Text>
            <Text numberOfLines={5} className="font-body text-sm text-t2">
              {book.description}
            </Text>
          </View>
        ) : null}
        <View className="gap-2 border-t border-border-subtle pt-4">
          {showBookLink && (
            <Pressable
              onPress={openBook}
              accessibilityRole="button"
              className="min-h-12 items-center justify-center rounded-md bg-sr px-4 py-3 active:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Text className="font-body-sb text-sm text-text">
                {t('book.viewFullBook')}
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={writeReview}
            accessibilityRole="button"
            className="min-h-12 items-center justify-center rounded-md px-4 py-3 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Text className="font-body-sb text-sm text-text">
              {t('book.writeReview')}
            </Text>
          </Pressable>
        </View>
        <Button
          label={t('common.done')}
          onPress={onClose}
          loading={saving}
          variant="primary"
        />
        {record.data && (
          <Button
            label={t('lists.removeBook')}
            onPress={requestRemoval}
            disabled={saving}
            variant="destructive"
          />
        )}
      </View>
      {confirmRemoving && (
        <View className="gap-3">
          <Text className="font-body text-sm text-t2">{book.title}</Text>
          {remove.isError && (
            <Text
              accessibilityRole="alert"
              className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
            >
              {t('lists.removeError')}
            </Text>
          )}
          <Button
            variant="destructive"
            label={t('lists.remove')}
            loading={remove.isPending}
            onPress={() => remove.mutate(undefined, { onSuccess: onClose })}
          />
          <Button
            variant="secondary"
            label={t('common.cancel')}
            disabled={remove.isPending}
            onPress={() => setConfirmRemoving(false)}
          />
        </View>
      )}
    </BottomSheet>
  )
}
