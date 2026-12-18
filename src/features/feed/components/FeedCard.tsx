import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Share, Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming
} from 'react-native-reanimated'
import { useRouter } from 'expo-router'
import {
  BookOpen,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Share2
} from 'lucide-react-native'
import { Avatar } from '~/components/ui/Avatar'
import { BookCover } from '~/components/ui/BookCover'
import { BottomSheet } from '~/components/ui/BottomSheet'
import { Button } from '~/components/ui/Button'
import { hapticTap } from '~/features/auth/utils/haptics'
import { BookReadingSheet } from '~/features/book/components/BookReadingSheet'
import { EditorialSpoilerText } from './EditorialSpoilerText'
import { ReportSheet } from '~/features/user/components/ReportSheet'
import { useToggleActivityLike } from '../hooks/useToggleActivityLike'
import type { FeedItem } from '../feed.queries'
import { useColors } from '~/theme/colors'
import { formatRelativeTime } from '~/lib/utils'
import { useUIStore } from '~/stores/ui.store'

const actionClassName =
  'items-center justify-center rounded-full hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'

// Reúne autoría, libro y conversación en una tarjeta editorial; las portadas conservan el protagonismo.
export function FeedCard({ item }: { item: FeedItem }) {
  const router = useRouter()
  const c = useColors()
  const { t } = useTranslation()
  const [isPeeking, setIsPeeking] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const { toggle, isPending } = useToggleActivityLike(item.id)
  const displayName = item.user.display_name ?? item.user.username
  const reducedMotion = useReducedMotion()
  const heartScale = useSharedValue(1)
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }]
  }))

  // Cambia el me gusta y acompaña la pulsación respetando la preferencia de movimiento reducido.
  function toggleLike() {
    void hapticTap()
    if (!reducedMotion) {
      heartScale.value = withSequence(
        withTiming(1.18, { duration: 100 }),
        withTiming(1, { duration: 150 })
      )
    }
    toggle(item.liked)
  }

  // Comparte el enlace existente sin exportar texto protegido de la reseña.
  function share() {
    void Share.share({
      message: t('feed.shareMessage', {
        title: item.book.title,
        url: `https://lexareads.app/book/${item.book.id}`
      })
    }).catch(() => useUIStore.getState().addToast(t('common.error')))
  }

  return (
    <>
      <View className="mx-4 mb-3 gap-4 rounded-[16px] border border-border-subtle bg-surface p-4">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.push(`/user/${item.user.username}`)}
            accessibilityRole="button"
            accessibilityLabel={t('feed.profileOf', { name: displayName })}
            className={`h-11 w-11 ${actionClassName}`}
          >
            <Avatar
              displayName={displayName}
              username={item.user.username}
              avatarUrl={item.user.avatar_url ?? undefined}
              size={40}
            />
          </Pressable>
          <Pressable
            onPress={() => router.push(`/user/${item.user.username}`)}
            accessibilityRole="button"
            className="min-h-11 min-w-0 flex-1 justify-center gap-0.5 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Text
              className="font-body-sb text-[15px] text-text"
              numberOfLines={1}
            >
              {displayName}
            </Text>
            <Text className="font-body text-[13px] text-t2" numberOfLines={2}>
              {t(`feed.verb.${item.activity_type}`)} ·{' '}
              {formatRelativeTime(item.created_at)}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShowOptions(true)}
            accessibilityRole="button"
            accessibilityLabel={t('feed.moreOptions')}
            className={`h-11 w-11 ${actionClassName}`}
          >
            <MoreHorizontal size={22} color={c.t2} />
          </Pressable>
        </View>
        {item.list_name && (
          <View className="self-start rounded-md bg-sr px-3 py-2">
            <Text className="font-body-sb text-xs text-text">
              {item.list_name}
            </Text>
          </View>
        )}
        <Pressable
          onPress={() => router.push(`/book/${item.book.id}`)}
          accessibilityRole="button"
          accessibilityLabel={t('feed.viewBook', { title: item.book.title })}
          className="flex-row items-center gap-4 rounded-[12px] bg-sr/60 p-3 hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <View
            className="rounded-[5px]"
            style={{ boxShadow: '1px 3px 7px rgba(0, 0, 0, 0.22)' }}
          >
            <BookCover book={item.book} width={64} height={96} />
          </View>
          <View className="min-w-0 flex-1 gap-1">
            <Text
              className="font-display-sb text-[18px] leading-[23px] text-text"
              numberOfLines={2}
            >
              {item.book.title}
            </Text>
            <Text className="font-body text-[13.5px] text-t2" numberOfLines={2}>
              {item.book.authors.join(', ') || t('feed.unknownAuthor')}
            </Text>
          </View>
        </Pressable>
        {item.review_preview ? (
          <EditorialSpoilerText
            body={item.review_preview}
            containsSpoilers={item.review_contains_spoilers}
            contentId={item.review_id ?? item.id}
            numberOfLines={4}
          />
        ) : null}
        <View className="flex-row flex-wrap items-center gap-1">
          <Pressable
            onPress={toggleLike}
            disabled={isPending}
            accessibilityRole="button"
            accessibilityState={{ selected: item.liked, disabled: isPending }}
            accessibilityLabel={t(item.liked ? 'feed.unlike' : 'feed.like', {
              count: item.likes_count
            })}
            className={`min-h-11 min-w-11 flex-row gap-1.5 px-2 ${actionClassName}`}
          >
            <Animated.View style={heartStyle}>
              <Heart
                size={21}
                color={item.liked ? c.accentSolid : c.t2}
                fill={item.liked ? c.accentSolid : 'none'}
                strokeWidth={1.7}
              />
            </Animated.View>
            <Text
              className={`font-body text-sm tabular-nums ${item.liked ? 'text-accent-solid' : 'text-t2'}`}
            >
              {item.likes_count}
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/comments/[id]',
                params: { id: item.id, type: 'activity' }
              })
            }
            accessibilityRole="button"
            accessibilityLabel={t('feed.comment')}
            className={`h-11 w-11 ${actionClassName}`}
          >
            <MessageCircle size={21} color={c.t2} />
          </Pressable>
          <Pressable
            onPress={share}
            accessibilityRole="button"
            accessibilityLabel={t('common.share')}
            className={`h-11 w-11 ${actionClassName}`}
          >
            <Share2 size={20} color={c.t2} />
          </Pressable>
          <Pressable
            onPress={() => setIsPeeking(true)}
            accessibilityRole="button"
            accessibilityLabel={t('feed.peekBook')}
            hitSlop={{ top: 4, bottom: 4 }}
            className="ml-auto min-h-[36px] min-w-11 flex-row items-center justify-center gap-2 rounded-full border border-border-subtle bg-sr px-3.5 hover:bg-sh active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <BookOpen size={17} color={c.text} />
            <Text className="font-body-sb text-sm text-text">
              {t('feed.peek')}
            </Text>
          </Pressable>
        </View>
      </View>
      {showOptions && (
        <BottomSheet
          title={t('feed.moreOptions')}
          onClose={() => setShowOptions(false)}
        >
          <Button
            label={t('feed.viewProfile')}
            variant="secondary"
            onPress={() => {
              setShowOptions(false)
              router.push(`/user/${item.user.username}`)
            }}
          />
          <Button
            label={t('feed.reportPost')}
            variant="secondary"
            onPress={() => {
              setShowOptions(false)
              setShowReport(true)
            }}
          />
        </BottomSheet>
      )}
      {isPeeking && (
        <BookReadingSheet
          book={item.book as any}
          onClose={() => setIsPeeking(false)}
        />
      )}
      {showReport && (
        <ReportSheet
          targetType="activity"
          targetId={item.id}
          targetName={t('feed.postBy', { username: item.user.username })}
          onClose={() => setShowReport(false)}
        />
      )}
    </>
  )
}
