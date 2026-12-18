import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronLeft, Send, Trash2, EyeOff } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar } from '~/components/ui/Avatar'
import { Button } from '~/components/ui/Button'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { Skeleton } from '~/components/ui/Skeleton'
import { hapticTap } from '~/features/auth/utils/haptics'
import { MAX_COMMENT_LENGTH } from '~/lib/content-limits'
import { formatRelativeTime } from '~/lib/utils'
import { useAuthStore } from '~/stores/auth.store'
import { useColors } from '~/theme/colors'
import { EditorialSpoilerText } from '../components/EditorialSpoilerText'
import { commentContextQueryOptions, type CommentRow } from '../feed.queries'
import { useComments } from '../hooks/useComments'
import { useCreateComment } from '../hooks/useCreateComment'
import { useDeleteComment } from '../hooks/useDeleteComment'

// Muestra un hilo solo cuando el padre es accesible y el lector acepta sus spoilers.
export default function CommentsScreen() {
  const { id, type } = useLocalSearchParams<{ id: string; type?: string }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const c = useColors()
  const { t } = useTranslation()
  const posting = useRef(false)
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const [containsSpoilers, setContainsSpoilers] = useState(false)
  const [revealedThread, setRevealedThread] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<CommentRow | null>(null)
  const userId = useAuthStore((s) => s.user?.id)
  const targetType = type === 'review' ? 'review' : 'activity'
  const validRoute =
    !!id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id
    ) &&
    (type == null || type === 'review' || type === 'activity')
  const context = useQuery({
    ...commentContextQueryOptions(targetType, id ?? ''),
    enabled: validRoute
  })
  const hidden =
    !!context.data?.containsSpoilers && revealedThread !== context.data.version
  const allowed = validRoute && context.isSuccess && !hidden
  const comments = useComments(targetType, id ?? '', allowed)
  const create = useCreateComment(targetType, id ?? '')
  const remove = useDeleteComment(targetType, id ?? '')
  const rows = comments.data?.pages.flatMap((page) => page.items) ?? []

  // Conserva el borrador si falla el envío y bloquea pulsaciones repetidas, incluido Enter.
  function submitComment() {
    const body = text.trim()
    if (
      !allowed ||
      comments.isError ||
      posting.current ||
      create.isPending ||
      !body ||
      body.length > MAX_COMMENT_LENGTH
    )
      return
    posting.current = true
    void hapticTap()
    create.mutate(
      { body, containsSpoilers },
      {
        onSuccess: () => {
          setText('')
          setContainsSpoilers(false)
        },
        onSettled: () => {
          posting.current = false
        }
      }
    )
  }

  // Revalida primero el padre para que un fallo o cambio de privacidad no se muestre como vacío.
  function retry() {
    void context.refetch()
    if (allowed) void comments.refetch()
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-bg"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ paddingTop: insets.top }}
    >
      <View className="border-b border-border-subtle bg-bg">
        <View className="w-full max-w-[680px] self-center flex-row items-center gap-3 px-4 py-3">
          <Pressable
            onPress={() => {
              if (router.canGoBack()) router.back()
              else router.replace('/(tabs)/feed')
            }}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            className="h-11 w-11 items-center justify-center rounded-full hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft size={24} color={c.text} />
          </Pressable>
          <View className="min-w-0 flex-1">
            <Text
              accessibilityRole="header"
              className="font-display-sb text-[28px] leading-[32px] tracking-[-0.56px] text-text"
            >
              {t('comments.title')}
            </Text>
            {context.isSuccess && context.data.bookTitle && (
              <Text
                numberOfLines={2}
                className="font-body text-[13px] leading-[18px] text-t2"
              >
                {context.data.bookTitle}
              </Text>
            )}
          </View>
        </View>
      </View>
      {!validRoute || context.isError ? (
        <View className="w-full max-w-[680px] flex-1 self-center justify-center gap-3 px-4">
          <Text
            accessibilityRole="alert"
            className="rounded-lg bg-error-bg p-3 font-body-sb text-sm text-error"
          >
            {t('comments.unavailable')}
          </Text>
          <Text className="font-body text-sm text-t2">
            {t('comments.unavailableHint')}
          </Text>
          {validRoute && (
            <Button
              label={t('common.retry')}
              variant="secondary"
              onPress={retry}
            />
          )}
        </View>
      ) : context.isPending ? (
        <View className="w-full max-w-[680px] self-center gap-4 p-4">
          <Skeleton height={64} animate={false} />
          <Skeleton height={64} animate={false} />
        </View>
      ) : hidden ? (
        <View className="w-full max-w-[680px] flex-1 self-center justify-center px-4">
          <View className="gap-4 rounded-[16px] bg-sr p-5">
            <EyeOff size={30} color={c.text} />
            <Text
              accessibilityRole="header"
              className="font-display-sb text-lg text-text"
            >
              {t('comments.spoilerThread')}
            </Text>
            <Text className="font-body text-sm text-t2">
              {t('comments.spoilerThreadHint')}
            </Text>
            <Button
              onPress={() => setRevealedThread(context.data.version)}
              label={t('comments.showThread')}
              variant="ghost"
            />
          </View>
        </View>
      ) : (
        <>
          <View className="w-full max-w-[680px] flex-1 self-center">
            {comments.isError ? (
              <View className="gap-3 p-4">
                <Text
                  accessibilityRole="alert"
                  className="rounded-lg bg-error-bg p-3 font-body text-sm text-error"
                >
                  {t('comments.loadError')}
                </Text>
                <Button
                  label={t('common.retry')}
                  variant="secondary"
                  onPress={retry}
                />
              </View>
            ) : comments.isPending ? (
              <View className="gap-4 p-5">
                <Skeleton height={64} animate={false} />
                <Skeleton height={64} animate={false} />
              </View>
            ) : (
              <FlashList
                data={rows}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingTop: 16,
                  paddingBottom: 24
                }}
                ListEmptyComponent={
                  <View className="gap-2 rounded-[16px] border border-border-subtle bg-surface p-5">
                    <Text className="font-display-sb text-lg text-text">
                      {t('comments.empty')}
                    </Text>
                    <Text className="font-body text-sm text-t2">
                      {t('comments.emptyHint')}
                    </Text>
                  </View>
                }
                ListFooterComponent={
                  comments.hasNextPage ? (
                    <Pressable
                      accessibilityRole="button"
                      disabled={comments.isFetchingNextPage}
                      onPress={() => void comments.fetchNextPage()}
                      className="min-h-11 items-center justify-center rounded-md bg-sr px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      {comments.isFetchingNextPage ? (
                        <ActivityIndicator color={c.text} />
                      ) : (
                        <Text className="font-body-sb text-sm text-text">
                          {t('comments.loadMore')}
                        </Text>
                      )}
                    </Pressable>
                  ) : null
                }
                renderItem={({ item }) => (
                  <View className="mb-3 flex-row items-start gap-3 rounded-[16px] border border-border-subtle bg-surface p-4">
                    <Avatar
                      displayName={
                        item.user?.display_name ??
                        item.user?.username ??
                        t('comments.reader')
                      }
                      username={item.user?.username ?? ''}
                      avatarUrl={item.user?.avatar_url ?? undefined}
                      size={36}
                    />
                    <View className="min-w-0 flex-1 gap-2">
                      <View className="gap-0.5">
                        <Text className="font-body-sb text-[15px] text-text">
                          {item.user?.display_name ??
                            item.user?.username ??
                            t('comments.reader')}
                        </Text>
                        <Text className="font-body text-[13px] text-t2">
                          {formatRelativeTime(item.created_at)}
                        </Text>
                      </View>
                      <EditorialSpoilerText
                        contentId={item.id}
                        body={item.body}
                        containsSpoilers={item.contains_spoilers}
                      />
                    </View>
                    {item.user_id === userId && (
                      <Pressable
                        onPress={() => {
                          remove.reset()
                          setDeleting(item)
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={t('comments.delete')}
                        className="h-11 w-11 items-center justify-center rounded-full hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <Trash2 size={20} color={c.text} />
                      </Pressable>
                    )}
                  </View>
                )}
              />
            )}
          </View>
          <View
            className="border-t border-border-subtle bg-surface"
            style={{ paddingBottom: insets.bottom + 12 }}
          >
            <View className="w-full max-w-[680px] self-center gap-2.5 px-4 pt-3">
              {create.isError && (
                <Text
                  accessibilityRole="alert"
                  className="rounded-lg bg-error-bg p-3 font-body text-sm text-error"
                >
                  {t('comments.sendError')}
                </Text>
              )}
              <TextInput
                value={text}
                editable={!create.isPending && !comments.isError}
                onChangeText={setText}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                accessibilityLabel={t('comments.placeholder')}
                placeholder={t('comments.placeholder')}
                placeholderTextColor={c.t2}
                maxLength={MAX_COMMENT_LENGTH}
                returnKeyType="send"
                onSubmitEditing={submitComment}
                className={`min-h-12 rounded-xl border-2 bg-surface px-3 py-2 font-body text-base text-text web:outline-none ${focused ? 'border-accent' : 'border-control-border'}`}
              />
              <View className="flex-row flex-wrap items-center justify-between gap-3">
                <Pressable
                  accessibilityRole="switch"
                  accessibilityState={{
                    checked: containsSpoilers,
                    disabled: create.isPending
                  }}
                  aria-checked={containsSpoilers}
                  disabled={create.isPending}
                  onPress={() => setContainsSpoilers((value) => !value)}
                  accessibilityLabel={t('book.spoilers')}
                  className="min-h-11 flex-row items-center gap-2 rounded-md px-1 hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <View
                    className={`h-6 w-10 justify-center rounded-full border px-0.5 ${containsSpoilers ? 'items-end border-accent-solid bg-accent-solid' : 'items-start border-control-border bg-sr'}`}
                  >
                    <View
                      className={`h-4 w-4 rounded-full ${containsSpoilers ? 'bg-on-accent' : 'bg-t2'}`}
                    />
                  </View>
                  <Text className="font-body text-sm text-text">
                    {t('book.spoilers')}
                  </Text>
                </Pressable>
                <View className="ml-auto">
                  <Button
                    label={t('comments.send')}
                    onPress={submitComment}
                    disabled={comments.isError || !text.trim()}
                    loading={create.isPending}
                    icon={
                      <Send
                        size={18}
                        color={
                          comments.isError || !text.trim() ? c.t2 : c.onAccent
                        }
                      />
                    }
                  />
                </View>
              </View>
            </View>
          </View>
        </>
      )}
      {deleting && (
        <ConfirmDialog
          title={t('comments.delete')}
          description={t('comments.deleteHint')}
          pending={remove.isPending}
          error={remove.isError ? t('comments.deleteError') : undefined}
          onConfirm={() =>
            remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
          }
          onClose={() => setDeleting(null)}
        />
      )}
    </KeyboardAvoidingView>
  )
}
