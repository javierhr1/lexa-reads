import { Button } from '~/components/ui/Button'
import { X } from 'lucide-react-native'
import { useQuery } from '@tanstack/react-query'
import { reviewBookQueryOptions } from '~/features/book/book.queries'
import { Skeleton } from '~/components/ui/Skeleton'
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { BookCover } from '~/components/ui/BookCover'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Controller, useForm } from 'react-hook-form'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { z } from 'zod'
import { useMyReview } from '~/features/book/hooks/useMyReview'
import { useUpsertReview } from '~/features/book/hooks/useUpsertReview'
import { MAX_REVIEW_LENGTH } from '~/lib/content-limits'
import { useColors } from '~/theme/colors'

// ─── Validación con Zod ───────────────────────────────────────

// El body requiere al menos 10 caracteres para forzar una reseña
// mínimamente útil en lugar de "muy bueno" o similar, y un tope que
// refleja el CHECK de DB (016_content_length_limits.sql).
// El schema se construye dentro del componente (useMemo) para que los
// mensajes de error pasen por i18n.
type ReviewFormValues = {
  body: string
  containsSpoilers: boolean
}

// ─── Pantalla ─────────────────────────────────────────────────

// Publica o edita una reseña sin perder el borrador ante errores o refetches de fondo.
export default function NewReviewScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const c = useColors()
  const { t } = useTranslation()

  const reviewSchema = useMemo(
    () =>
      z.object({
        body: z
          .string()
          .trim()
          .min(10, t('book.reviewMin'))
          .max(
            MAX_REVIEW_LENGTH,
            t('book.reviewMax', { max: MAX_REVIEW_LENGTH })
          ),
        containsSpoilers: z.boolean()
      }),
    [t]
  )

  // bookId viene de la URL: /review/new?bookId=xxx
  const { bookId } = useLocalSearchParams<{ bookId: string }>()

  // Cargamos la reseña existente para precargarlo si es una edición.
  const reviewQuery = useMyReview(bookId ?? '')
  const { data: existingReview, isLoading: loadingReview } = reviewQuery
  const bookQuery = useQuery(reviewBookQueryOptions(bookId ?? ''))
  const posting = useRef(false)
  const [confirmLeaving, setConfirmLeaving] = useState(false)
  const [editorFocused, setEditorFocused] = useState(false)
  const isEditing = !!existingReview

  // Mutación para crear o actualizar — el hook decide INSERT vs UPDATE
  // basándose en si params.reviewId está presente.
  const upsertMutation = useUpsertReview(bookId ?? '')

  // react-hook-form con zod como resolver de validación.
  // defaultValues vacíos inicialmente; reset() los rellena cuando carga existingReview.
  const {
    control,
    handleSubmit,
    formState: { errors, isValid, isDirty },
    watch,
    reset
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { body: '', containsSpoilers: false },
    // revalidamos en cada cambio para que el botón se active en tiempo real
    mode: 'onChange'
  })

  useEffect(() => {
    if (existingReview && !isDirty) {
      reset({
        body: existingReview.body,
        containsSpoilers: existingReview.contains_spoilers ?? false
      })
    }
  }, [existingReview, isDirty, reset])

  const bodyValue = watch('body')
  const charCount = bodyValue?.length ?? 0

  // Confirma primero la carga de la reseña y envía una sola escritura por gesto.
  function onSubmit(values: ReviewFormValues) {
    if (
      !bookId ||
      reviewQuery.isError ||
      bookQuery.isError ||
      posting.current ||
      upsertMutation.isPending
    )
      return
    posting.current = true

    upsertMutation.mutate(
      {
        bookId,
        body: values.body,
        containsSpoilers: values.containsSpoilers,
        // Si existe reseña → edición; si no → creación.
        reviewId: existingReview?.id,
        userBookId: existingReview?.user_book_id ?? undefined
      },
      {
        // onSuccess al nivel de la llamada: volvemos atrás solo si hay éxito.
        // Los errores ya los maneja queryClient.defaultOptions.mutations.onError
        // mostrando un toast automático.
        onSuccess: finishEditing,
        onSettled: () => {
          posting.current = false
        }
      }
    )
  }

  // Al entrar desde un enlace directo también ofrece un destino válido después de guardar o cerrar.
  function finishEditing() {
    if (router.canGoBack()) router.back()
    else if (bookQuery.data)
      router.replace({
        pathname: '/book/[id]',
        params: { id: bookQuery.data.id }
      })
    else router.replace('/(tabs)/feed')
  }

  // Pide confirmar antes de descartar un borrador desde el botón de cierre del editor.
  function requestClose() {
    if (upsertMutation.isPending) return
    if (isDirty) setConfirmLeaving(true)
    else finishEditing()
  }

  // Mostramos un spinner mientras cargamos la reseña existente para
  // no mostrar el formulario en blanco antes de precargarlo.
  if (bookId && (loadingReview || bookQuery.isPending)) {
    return (
      <View className="flex-1 bg-bg items-center justify-center">
        <View className="w-full max-w-[680px] gap-4 self-center px-container">
          <Skeleton height={48} animate={false} />
          <Skeleton height={180} animate={false} />
        </View>
      </View>
    )
  }

  if (!bookId || reviewQuery.isError || bookQuery.isError)
    return (
      <View className="flex-1 bg-bg">
        <View className="w-full max-w-[680px] flex-1 justify-center gap-4 self-center px-container">
          <Text
            accessibilityRole="alert"
            className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
          >
            {t('reviews.editorLoadError')}
          </Text>
          <Pressable
            onPress={() => {
              void reviewQuery.refetch()
              void bookQuery.refetch()
            }}
            accessibilityRole="button"
            className="min-h-12 items-center justify-center rounded-md bg-sr px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Text className="font-body-sb text-[13px] text-text">
              {t('common.retry')}
            </Text>
          </Pressable>
          <Pressable
            onPress={finishEditing}
            accessibilityRole="button"
            className="min-h-12 items-center justify-center rounded-md px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Text className="font-body-sb text-[13px] text-text">
              {t('common.back')}
            </Text>
          </Pressable>
        </View>
      </View>
    )

  return (
    // Stack.Screen permite configurar la presentación de esta ruta
    // como un modal nativo sin modificar _layout.tsx.
    <>
      <Stack.Screen
        options={{
          presentation: 'modal',
          headerShown: false
        }}
      />

      <KeyboardAvoidingView
        className="flex-1 bg-bg"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 24
          }}
        >
          <View className="w-full max-w-[680px] self-center">
            {/* Header */}
            <View className="flex-row items-center justify-between px-container pb-4 pt-3">
              <Text
                accessibilityRole="header"
                className="flex-1 font-display-sb text-xl text-text"
              >
                {isEditing ? t('book.editReview') : t('book.writeReview')}
              </Text>
              <Pressable
                onPress={requestClose}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                className="h-11 w-11 items-center justify-center rounded-md active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X size={22} color={c.t2} />
              </Pressable>
            </View>

            <View className="gap-5 px-container">
              <View className="flex-row items-center gap-4 rounded-card border border-border-subtle bg-surface p-3.5">
                {bookQuery.data && (
                  <View
                    className="rounded-md"
                    style={{
                      boxShadow:
                        '0 4px 10px rgba(18, 12, 8, 0.16), 0 1px 2px rgba(18, 12, 8, 0.12)'
                    }}
                  >
                    <BookCover book={bookQuery.data} width={48} height={72} />
                  </View>
                )}
                <View className="min-w-0 flex-1 gap-1">
                  <Text className="font-display-sb text-lg text-text">
                    {bookQuery.data?.title}
                  </Text>
                  <Text className="font-body text-sm text-t2">
                    {bookQuery.data?.authors?.join(', ')}
                  </Text>
                </View>
              </View>
              {/* ── Texto de la reseña ──────────────────────── */}
              <View className="mb-2">
                <Text className="mb-3 font-display-sb text-md text-text">
                  {t('book.yourReview')}
                </Text>

                <Controller
                  control={control}
                  name="body"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      value={value}
                      onChangeText={onChange}
                      onFocus={() => setEditorFocused(true)}
                      onBlur={() => {
                        setEditorFocused(false)
                        onBlur()
                      }}
                      accessibilityLabel={t('book.yourReview')}
                      editable={!upsertMutation.isPending}
                      aria-invalid={!!errors.body}
                      multiline
                      maxLength={MAX_REVIEW_LENGTH}
                      // ~8 líneas de altura mínima para invitar a escribir más
                      numberOfLines={8}
                      placeholder={t('book.reviewPlaceholder')}
                      placeholderTextColor={c.t3}
                      className="min-h-[248px] rounded-card border-2 bg-surface px-4 py-4 font-display text-[18px] leading-[28px] text-text web:outline-none"
                      style={{
                        borderColor: errors.body
                          ? c.error
                          : editorFocused
                            ? c.accent
                            : c.controlBorder
                      }}
                      textAlignVertical="top"
                    />
                  )}
                />

                {/* Contador de caracteres + mensaje de error */}
                <View className="mt-2 flex-row flex-wrap justify-between gap-2">
                  {errors.body ? (
                    <Text
                      accessibilityRole="alert"
                      className="shrink rounded-md bg-error-bg p-2 font-body text-[13px] text-error"
                    >
                      {errors.body.message}
                    </Text>
                  ) : null}
                  <Text className="ml-auto font-body text-[13px] tabular-nums text-t2">
                    {t('book.charsCount', { count: charCount })}
                  </Text>
                </View>
              </View>

              {/* ── Toggle spoilers ──────────────────────────── */}
              <Controller
                control={control}
                name="containsSpoilers"
                render={({ field: { onChange, value } }) => (
                  <View className="flex-row items-center justify-between rounded-card border border-border-subtle bg-sr px-4 py-3">
                    <View className="mr-3 flex-1">
                      <Text className="font-body-md text-sm text-text">
                        {t('book.spoilers')}
                      </Text>
                      <Text className="mt-0.5 font-body text-[13px] text-t2">
                        {t('book.spoilerToggleDesc')}
                      </Text>
                    </View>
                    <Switch
                      value={value}
                      disabled={upsertMutation.isPending}
                      accessibilityLabel={t('book.spoilers')}
                      onValueChange={onChange}
                      // Colores del toggle adaptados al tema de la app (incluye activeThumbColor en web)
                      trackColor={{
                        false: c.controlBorder,
                        true: c.accentSolid
                      }}
                      thumbColor={value ? c.onAccent : c.surface}
                      {...(Platform.OS === 'web'
                        ? ({ activeThumbColor: c.onAccent } as Record<
                            string,
                            unknown
                          >)
                        : {})}
                      className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    />
                  </View>
                )}
              />

              {upsertMutation.isError && (
                <Text
                  accessibilityRole="alert"
                  className="rounded-md bg-error-bg p-3 font-body text-sm text-error"
                >
                  {t('reviews.saveError')}
                </Text>
              )}
              <Button
                label={
                  isEditing ? t('common.saveChanges') : t('book.publishReview')
                }
                variant="primary"
                onPress={handleSubmit(onSubmit)}
                disabled={!isValid}
                loading={upsertMutation.isPending}
              />

              {/* Aviso sobre la política de edición */}
              <Text className="mt-1 text-center font-body text-[13px] text-t2">
                {t('book.editReviewPolicy')}
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {confirmLeaving && (
        <ConfirmDialog
          title={t('reviews.leaveTitle')}
          description={t('reviews.leaveHint')}
          confirmLabel={t('reviews.discard')}
          pending={false}
          onConfirm={finishEditing}
          onClose={() => setConfirmLeaving(false)}
        />
      )}
    </>
  )
}
