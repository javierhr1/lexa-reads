import { useState } from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View
} from 'react-native'
import { BookOpen, Check, Globe, Lock } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '~/components/ui/Button'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { ErrorState } from '~/components/ui/ErrorState'
import { hapticSelection, hapticTap } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'
import { useAuthStore } from '~/stores/auth.store'
import { fixed, useColors } from '~/theme/colors'
import { ListHeader, ListLoading } from '../components/ListControls'
import { useCreateList } from '../hooks/useCreateList'
import { useList } from '../hooks/useList'
import { useUpdateList } from '../hooks/useUpdateList'
import type { ListDetail } from '../list.queries'

// Resuelve permisos antes de montar el formulario para no mostrar datos editables de otro lector.
export default function ListEditorScreen() {
  const { slug, bookId, bookTitle } = useLocalSearchParams<{
    slug?: string
    bookId?: string
    bookTitle?: string
  }>()
  const query = useList(slug ?? '')
  const uid = useAuthStore((s) => s.user?.id)
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-bg"
      style={{ paddingTop: insets.top }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {slug &&
        (query.isPending ||
          (query.isError && !query.data) ||
          !query.data ||
          query.data.user_id !== uid) && (
          <ListHeader
            title={t('lists.editTitle')}
            maxWidthClass="max-w-[640px]"
          />
        )}
      {slug && query.isError && query.data && (
        <View className="w-full max-w-[640px] gap-2.5 self-center px-container pt-3">
          <Text
            accessibilityRole="alert"
            className="rounded-md bg-error-bg px-3.5 py-2.5 font-body text-[13.5px] text-error"
          >
            {t('common.error')}
          </Text>
          <Button
            label={t('common.retry')}
            variant="destructive"
            onPress={() => {
              void query.refetch()
            }}
          />
        </View>
      )}
      {slug && query.isPending ? (
        <ListLoading variant="form" />
      ) : slug && query.isError && !query.data ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : slug && (!query.data || query.data.user_id !== uid) ? (
        <ErrorState message={t('lists.notEditable')} />
      ) : (
        <ListForm
          key={query.data?.id ?? 'new'}
          list={slug ? (query.data ?? undefined) : undefined}
          bookId={bookId}
          bookTitle={bookTitle}
        />
      )}
    </KeyboardAvoidingView>
  )
}

// Crear y editar comparten validación; una recarga no reemplaza el borrador que ya se está escribiendo.
function ListForm({
  list,
  bookId,
  bookTitle
}: {
  list?: ListDetail
  bookId?: string
  bookTitle?: string
}) {
  const { t } = useTranslation()
  const c = useColors()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [name, setName] = useState(list?.name ?? '')
  const [description, setDescription] = useState(list?.description ?? '')
  const [visibility, setVisibility] = useState<'public' | 'private'>(
    list?.visibility ?? 'private'
  )
  const [focusedField, setFocusedField] = useState<
    'name' | 'description' | null
  >(null)
  const [discard, setDiscard] = useState(false)
  const create = useCreateList()
  const update = useUpdateList(list?.slug ?? '')
  const mutation = list ? update : create
  const nameTooShort = name.trim().length > 0 && name.trim().length < 2
  const valid =
    name.trim().length >= 2 &&
    name.trim().length <= 60 &&
    description.length <= 200
  const dirty =
    name !== (list?.name ?? '') ||
    description !== (list?.description ?? '') ||
    visibility !== (list?.visibility ?? 'private')

  // Guarda el borrador; el enlace permanece estable y los errores conservan todos los campos.
  function save() {
    if (!valid || mutation.isPending) return
    void hapticTap()
    if (list) {
      update.mutate(
        {
          listId: list.id,
          name: name.trim(),
          description: description.trim() || null,
          visibility
        },
        {
          onSuccess: () =>
            router.replace({
              pathname: '/list/[slug]',
              params: { slug: list.slug }
            })
        }
      )
    } else {
      create.mutate(
        {
          name: name.trim(),
          description: description.trim() || undefined,
          visibility,
          accentColor: fixed.status.reading
        },
        {
          onSuccess: (created) => {
            if (bookId) {
              router.replace({
                pathname: '/book/add-to-list',
                params: { bookId, bookTitle: bookTitle ?? '' }
              })
            } else {
              router.replace({
                pathname: '/list/[slug]',
                params: { slug: created.slug }
              })
            }
          }
        }
      )
    }
  }

  // Abandona el formulario desde su acción explícita, conservando una confirmación si hay cambios.
  function cancel() {
    if (dirty) setDiscard(true)
    else leave()
  }

  // Regresa al origen o al perfil cuando no hay historial de navegación.
  function leave() {
    if (router.canGoBack()) router.back()
    else router.replace('/profile')
  }

  return (
    <>
      <ListHeader
        title={t(list ? 'lists.editTitle' : 'lists.newTitle')}
        maxWidthClass="max-w-[640px]"
        onBack={() => {
          if (!mutation.isPending) cancel()
        }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 36 }}
      >
        <View className="w-full max-w-[640px] gap-6 self-center px-container pt-7">
          <View className="gap-2">
            <Text
              accessibilityRole="header"
              className="font-display-sb text-[28px] leading-[34px] tracking-[-0.02em] text-text"
            >
              {t(list ? 'lists.editHeading' : 'lists.newHeading')}
            </Text>
            {bookId ? (
              <View className="mt-1 flex-row items-center gap-2.5 rounded-md border border-border-subtle bg-sr px-3.5 py-2.5">
                <BookOpen
                  size={16}
                  color={c.accent}
                  strokeWidth={1.8}
                  aria-hidden
                />
                <Text className="min-w-0 flex-1 font-body text-[14px] leading-[20px] text-t2">
                  {t('lists.createForBook', { title: bookTitle })}
                </Text>
              </View>
            ) : (
              <Text className="font-body text-[15px] leading-[22px] text-t2">
                {t('lists.formHint')}
              </Text>
            )}
          </View>

          <View className="gap-2">
            <Text className="font-body-sb text-[13.5px] leading-[18px] text-text">
              {t('lists.name')}
            </Text>
            <TextInput
              accessibilityLabel={t('lists.name')}
              value={name}
              onChangeText={setName}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
              maxLength={60}
              editable={!mutation.isPending}
              aria-invalid={nameTooShort}
              placeholder={t('lists.nameExample')}
              placeholderTextColor={c.t3}
              selectionColor={c.accent}
              className="min-h-12 rounded-md border-2 bg-surface px-4 py-3 font-body text-base text-text web:outline-none"
              style={{
                borderColor: nameTooShort
                  ? c.error
                  : focusedField === 'name'
                    ? c.accent
                    : c.controlBorder
              }}
            />
            <View className="flex-row items-center justify-between gap-2">
              {nameTooShort ? (
                <Text
                  accessibilityRole="alert"
                  className="font-body text-[12.5px] text-error"
                >
                  {t('lists.nameHint')}
                </Text>
              ) : (
                <View />
              )}
              <Text className="font-body text-[12.5px] tabular-nums text-t3">
                {name.length}/60
              </Text>
            </View>
          </View>

          <View className="gap-2">
            <Text className="font-body-sb text-[13.5px] leading-[18px] text-text">
              {t('lists.description')}{' '}
              <Text className="font-body text-t2">{t('lists.optional')}</Text>
            </Text>
            <TextInput
              accessibilityLabel={t('lists.description')}
              value={description}
              onChangeText={setDescription}
              onFocus={() => setFocusedField('description')}
              onBlur={() => setFocusedField(null)}
              editable={!mutation.isPending}
              multiline
              maxLength={200}
              placeholder={t('lists.descPlaceholder')}
              placeholderTextColor={c.t3}
              selectionColor={c.accent}
              style={{
                minHeight: 116,
                textAlignVertical: 'top',
                borderColor:
                  focusedField === 'description' ? c.accent : c.controlBorder
              }}
              className="rounded-md border-2 bg-surface px-4 py-3 font-body text-base leading-[22px] text-text web:outline-none"
            />
            <Text className="self-end font-body text-[12.5px] tabular-nums text-t3">
              {description.length}/200
            </Text>
          </View>

          <View className="gap-2.5" accessibilityRole="radiogroup">
            <Text className="font-body-sb text-[13.5px] leading-[18px] text-text">
              {t('lists.visibility')}
            </Text>
            {(['private', 'public'] as const).map((v) => {
              const selected = visibility === v
              const Icon = v === 'private' ? Lock : Globe
              return (
                <Pressable
                  key={v}
                  accessibilityRole="radio"
                  aria-checked={selected}
                  accessibilityLabel={t('lists.' + v)}
                  accessibilityState={{
                    checked: selected,
                    disabled: mutation.isPending
                  }}
                  disabled={mutation.isPending}
                  onPress={() => {
                    if (!selected) void hapticSelection()
                    setVisibility(v)
                  }}
                  className={cn(
                    'min-h-12 flex-row items-start gap-3.5 rounded-card border-2 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                    selected
                      ? 'border-accent bg-sr'
                      : 'border-border-subtle bg-surface active:bg-sr/60 hover:bg-sr/50'
                  )}
                >
                  <View
                    className={cn(
                      'mt-0.5 h-9 w-9 shrink-0 items-center justify-center rounded-full border',
                      selected
                        ? 'border-border-subtle bg-surface'
                        : 'border-transparent bg-sr'
                    )}
                    aria-hidden
                  >
                    <Icon
                      size={17}
                      color={selected ? c.accent : c.t2}
                      strokeWidth={1.8}
                    />
                  </View>
                  <View className="min-w-0 flex-1 gap-1">
                    <Text className="font-body-sb text-[15px] leading-[20px] text-text">
                      {t('lists.' + v)}
                    </Text>
                    <Text className="font-body text-[13.5px] leading-[19px] text-t2">
                      {t('lists.' + v + 'Hint')}
                    </Text>
                  </View>
                  <View
                    className={cn(
                      'mt-1 h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                      selected
                        ? 'border-accent bg-accent-solid'
                        : 'border-control-border bg-transparent'
                    )}
                    aria-hidden
                  >
                    {selected && (
                      <Check size={12} color={c.onAccent} strokeWidth={2.8} />
                    )}
                  </View>
                </Pressable>
              )
            })}
          </View>

          {mutation.isError && (
            <Text
              accessibilityRole="alert"
              className="rounded-md bg-error-bg px-3.5 py-3 font-body text-[13.5px] leading-[20px] text-error"
            >
              {t('lists.saveError')}
            </Text>
          )}

          <View className="gap-2.5 pt-2">
            <Button
              label={t(list ? 'common.saveChanges' : 'lists.createList')}
              variant="primary"
              disabled={!valid || (!!list && !dirty)}
              loading={mutation.isPending}
              onPress={save}
            />
            <Button
              label={t('common.cancel')}
              variant="ghost"
              disabled={mutation.isPending}
              onPress={() => {
                void hapticTap()
                cancel()
              }}
            />
          </View>
        </View>
      </ScrollView>
      {discard && (
        <ConfirmDialog
          title={t('lists.discardTitle')}
          description={t('lists.discardHint')}
          pending={false}
          confirmLabel={t('lists.discard')}
          onConfirm={leave}
          onClose={() => setDiscard(false)}
        />
      )}
    </>
  )
}
