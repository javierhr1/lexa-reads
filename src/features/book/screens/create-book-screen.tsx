import { Button } from '~/components/ui/Button'
import { ChevronLeft } from 'lucide-react-native'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type * as ImagePicker from 'expo-image-picker'
import { Image } from 'expo-image'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BookCover } from '~/components/ui/BookCover'
import { catalogFacetsQueryOptions } from '../catalog.queries'
import { CatalogTermPicker } from '../components/CatalogTermPicker'
import { useCreateBook } from '../hooks/useCreateBook'
import { useSearchBooks } from '../hooks/useSearchBook'
import { useDebounce } from '~/lib/useDebounce'
import { useAuthStore } from '~/stores/auth.store'
import { useColors } from '~/theme/colors'
import { pickBookCover } from '../pick-cover'
import { isIsbn13, normalizeIsbn13 } from '../isbn'

// Reúne datos bilingües, términos y propuestas antes de crear una ficha compartida.
export default function CreateBookScreen() {
  const router = useRouter()
  const { title: initialTitle, isbn: initialIsbn } = useLocalSearchParams<{
    title?: string
    isbn?: string
  }>()
  const { t, i18n } = useTranslation()
  const c = useColors()
  const insets = useSafeAreaInsets()
  const createBook = useCreateBook()
  const facets = useQuery(catalogFacetsQueryOptions())
  const userId = useAuthStore((s) => s.user?.id)
  const searchedIsbn = isIsbn13(initialIsbn ?? initialTitle ?? '')
  const [title, setTitle] = useState(searchedIsbn ? '' : (initialTitle ?? ''))
  const [author, setAuthor] = useState('')
  const [isbn, setIsbn] = useState(
    searchedIsbn ? normalizeIsbn13(initialIsbn ?? initialTitle ?? '') : ''
  )
  const [genres, setGenres] = useState<string[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [descriptionEs, setDescriptionEs] = useState('')
  const [descriptionEn, setDescriptionEn] = useState('')
  const [publishedYear, setPublishedYear] = useState('')
  const [covers, setCovers] = useState<ImagePicker.ImagePickerAsset[]>([])
  const [error, setError] = useState('')
  const [focusedField, setFocusedField] = useState<string | null>(null)
  const matches = useSearchBooks(useDebounce(title.trim(), 350))

  // Abre la galería y suma hasta tres propuestas de portada para la votación.
  async function selectCover() {
    try {
      const image = await pickBookCover()
      if (!image) return
      setError('')
      setCovers((current) =>
        current.length < 3 ? [...current, image] : current
      )
    } catch (cause) {
      setError(
        t(
          cause instanceof Error && cause.message === 'cover-too-large'
            ? 'createBook.coverTooLarge'
            : 'createBook.coverError'
        )
      )
    }
  }

  // Valida el formulario y solicita al hook que guarde la ficha y sus propuestas.
  async function saveBook() {
    const cleanTitle = title.trim()
    const cleanAuthor = author.trim()
    const cleanIsbn = normalizeIsbn13(isbn)
    if (!cleanTitle || !cleanAuthor) {
      setError(t('createBook.required'))
      return
    }
    if (cleanIsbn && cleanIsbn.length !== 13) {
      setError(t('createBook.invalidIsbn'))
      return
    }
    if (!descriptionEs.trim() && !descriptionEn.trim()) {
      setError(t('createBook.descriptionRequired'))
      return
    }
    const year = publishedYear ? Number(publishedYear) : null
    if (
      publishedYear &&
      (!/^\d{4}$/.test(publishedYear) || year! < 1000 || year! > 2100)
    ) {
      setError(t('createBook.invalidDetails'))
      return
    }
    if (!userId || createBook.isPending) return
    setError('')
    try {
      const book = await createBook.mutateAsync([
        {
          title: cleanTitle,
          author: cleanAuthor,
          isbn13: cleanIsbn || null,
          genres,
          tags,
          descriptionEs: descriptionEs.trim(),
          descriptionEn: descriptionEn.trim(),
          publishedYear: year,
          locale: i18n.language.startsWith('en') ? 'en' : 'es'
        },
        covers.map((cover) => cover.base64!).filter(Boolean),
        userId
      ])
      router.replace({ pathname: '/book/[id]', params: { id: book.id } })
    } catch {
      setError(t('createBook.saveError'))
    }
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="w-full max-w-[680px] self-center gap-5 px-container py-6">
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            className="min-h-12 flex-row items-center gap-1 self-start rounded-md pr-2 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft size={20} color={c.accentText} strokeWidth={1.8} />
            <Text className="font-body-sb text-[13.5px] text-accent-text">
              {t('common.back')}
            </Text>
          </Pressable>
          <Text
            accessibilityRole="header"
            className="font-display-sb text-xl text-text"
          >
            {t('createBook.title')}
          </Text>
          <Text className="rounded-card border border-border-subtle bg-sr p-4 font-body text-sm leading-6 text-t2">
            {t('createBook.sharedHint')}
          </Text>
          <View className="gap-4">
            {(
              [
                ['title', title, setTitle, t('createBook.bookTitle')],
                ['author', author, setAuthor, t('createBook.author')],
                ['isbn', isbn, setIsbn, t('createBook.isbn')]
              ] as const
            ).map(([key, value, change, label]) => (
              <View key={key} className="gap-2">
                <Text className="font-body-sb text-[13.5px] text-text">
                  {label}
                </Text>
                <TextInput
                  value={value}
                  onChangeText={change}
                  onFocus={() => setFocusedField(key)}
                  onBlur={() =>
                    setFocusedField((current) =>
                      current === key ? null : current
                    )
                  }
                  accessibilityLabel={label}
                  keyboardType={key === 'isbn' ? 'numeric' : 'default'}
                  maxLength={key === 'title' ? 500 : key === 'isbn' ? 20 : 200}
                  placeholder={label}
                  placeholderTextColor={c.t3}
                  className="min-h-14 rounded-md border-2 bg-surface px-4 font-body text-base text-text web:outline-none"
                  style={{
                    borderColor:
                      focusedField === key ? c.accent : c.controlBorder
                  }}
                />
                {key === 'title' && matches.data && matches.data.length > 0 && (
                  <View className="gap-3 rounded-md border border-border-subtle bg-surface p-2">
                    <Text className="px-2 py-1 font-body-sb text-[13.5px] text-t2">
                      {t('createBook.possibleMatches')}
                    </Text>
                    {matches.data.slice(0, 3).map((book) => (
                      <Pressable
                        key={book.id}
                        accessibilityRole="button"
                        accessibilityLabel={t('search.openBook', {
                          title: book.title
                        })}
                        onPress={() =>
                          router.replace({
                            pathname: '/book/[id]',
                            params: { id: book.id }
                          })
                        }
                        className="min-h-14 flex-row items-center gap-3 rounded-md p-2 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <BookCover book={book} width={36} height={54} />
                        <View className="min-w-0 flex-1">
                          <Text
                            numberOfLines={1}
                            className="font-display-sb text-sm text-text"
                          >
                            {book.title}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="font-body text-xs text-t2"
                          >
                            {book.authors?.[0]}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
          <CatalogTermPicker
            kind="genre"
            title={t('createBook.genres')}
            selected={genres}
            onChange={setGenres}
            facets={facets.data ?? []}
            max={8}
          />
          <CatalogTermPicker
            kind="tag"
            title={t('createBook.tags')}
            selected={tags}
            onChange={setTags}
            facets={facets.data ?? []}
            max={12}
          />
          {facets.isError && (
            <Pressable
              onPress={() => void facets.refetch()}
              accessibilityRole="button"
              className="min-h-12 justify-center self-start rounded-md px-2 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Text className="font-body-sb text-[13.5px] text-accent-text">
                {t('common.retry')}
              </Text>
            </Pressable>
          )}
          <View className="gap-3">
            <Text className="font-display-sb text-lg text-text">
              {t('createBook.descriptionHint')}
            </Text>
            {(
              [
                [
                  'desc-es',
                  descriptionEs,
                  setDescriptionEs,
                  t('createBook.descriptionEs')
                ],
                [
                  'desc-en',
                  descriptionEn,
                  setDescriptionEn,
                  t('createBook.descriptionEn')
                ]
              ] as const
            ).map(([fieldKey, value, change, label]) => (
              <View key={fieldKey} className="gap-2">
                <Text className="font-body-sb text-[13.5px] text-text">
                  {label}
                </Text>
                <TextInput
                  multiline
                  value={value}
                  onChangeText={change}
                  onFocus={() => setFocusedField(fieldKey)}
                  onBlur={() =>
                    setFocusedField((current) =>
                      current === fieldKey ? null : current
                    )
                  }
                  accessibilityLabel={label}
                  maxLength={5000}
                  placeholder={label}
                  placeholderTextColor={c.t3}
                  textAlignVertical="top"
                  className="min-h-28 rounded-md border-2 bg-surface px-4 py-3 font-body text-base text-text web:outline-none"
                  style={{
                    borderColor:
                      focusedField === fieldKey ? c.accent : c.controlBorder
                  }}
                />
              </View>
            ))}
          </View>
          <View className="gap-2">
            <Text className="font-body-sb text-[13.5px] text-text">
              {t('createBook.publishedYear')}
            </Text>
            <TextInput
              value={publishedYear}
              onChangeText={setPublishedYear}
              onFocus={() => setFocusedField('year')}
              onBlur={() =>
                setFocusedField((current) =>
                  current === 'year' ? null : current
                )
              }
              accessibilityLabel={t('createBook.publishedYear')}
              keyboardType="number-pad"
              maxLength={4}
              placeholder={t('createBook.publishedYear')}
              placeholderTextColor={c.t3}
              className="min-h-14 rounded-md border-2 bg-surface px-4 font-body text-base text-text web:outline-none"
              style={{
                borderColor:
                  focusedField === 'year' ? c.accent : c.controlBorder
              }}
            />
          </View>
          <View className="gap-3">
            <Text className="font-body-sb text-[13.5px] text-text">
              {t('createBook.cover')}
            </Text>
            <View className="flex-row flex-wrap gap-3">
              {covers.map((cover) => (
                <Pressable
                  key={cover.uri}
                  onPress={() =>
                    setCovers((current) =>
                      current.filter((item) => item.uri !== cover.uri)
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={t('createBook.removeCover')}
                  className="rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Image
                    source={{ uri: cover.uri }}
                    style={{ width: 96, height: 144, borderRadius: 5 }}
                  />
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={selectCover}
              disabled={covers.length >= 3}
              accessibilityRole="button"
              accessibilityState={{ disabled: covers.length >= 3 }}
              className="min-h-12 items-center justify-center rounded-md border border-control-border bg-surface px-4 active:bg-sr disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Text className="font-body-sb text-sm text-text">
                {t('createBook.chooseCover')}
              </Text>
            </Pressable>
            <Text className="font-body text-xs text-t2">
              {t('createBook.coverOptional')}
            </Text>
          </View>
          {!!error && (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
            >
              {error}
            </Text>
          )}
          <Button
            label={t(
              createBook.isPending ? 'createBook.saving' : 'createBook.save'
            )}
            onPress={saveBook}
            loading={createBook.isPending}
            variant="primary"
          />
        </View>
      </ScrollView>
    </View>
  )
}
