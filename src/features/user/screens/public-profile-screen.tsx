import { useLocalSearchParams, useRouter } from 'expo-router'
import {
  Ban,
  ChevronLeft,
  Flag,
  MessageCircle,
  MoreHorizontal
} from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomSheet } from '~/components/ui/BottomSheet'
import { Button } from '~/components/ui/Button'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { ErrorState } from '~/components/ui/ErrorState'
import { StateView } from '~/components/ui/StateView'
import { hapticTap } from '~/features/auth/utils/haptics'
import { useStartDM } from '~/features/chat/hooks/useStartDM'
import { useAuthStore } from '~/stores/auth.store'
import { useColors } from '~/theme/colors'
import { IdentityCard } from '../components/IdentityCard'
import { ProfileStats } from '../components/ProfileStats'
import { ProfileSkeleton } from '../components/ProfileSkeleton'
import { ProfileLists } from '../components/ProfileLists'
import { ProfileSectionBoundary } from '../components/ProfileSection'
import { RecentReads } from '../components/RecentReads'
import { FollowButton } from '../components/FollowButton'
import { ReportSheet } from '../components/ReportSheet'
import { useProfile, useProfileContent } from '../hooks/useProfile'
import { useBlockUser } from '../hooks/useBlockUser'

// Mantiene visible la ficha editorial y consulta el contenido únicamente cuando la relación concede acceso.
export default function PublicProfileScreen() {
  const { username = '' } = useLocalSearchParams<{ username: string }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const c = useColors()
  const { t } = useTranslation()
  const userId = useAuthStore((s) => s.user?.id)
  const query = useProfile(username)
  const profile = query.data
  const own = !!profile && profile.id === userId
  const visible =
    !!profile &&
    (own ||
      !profile.is_private ||
      (profile.follow_status === 'accepted' &&
        !query.isFetching &&
        !query.isError))
  const content = useProfileContent(profile?.id ?? '', visible)
  const startDM = useStartDM()
  const { block } = useBlockUser(profile?.id ?? '', username)
  const [menu, setMenu] = useState(false)
  const [report, setReport] = useState(false)
  const [confirmBlock, setConfirmBlock] = useState(false)

  // Vuelve al origen o a la búsqueda cuando se abre el perfil mediante un enlace directo.
  function goBack() {
    if (router.canGoBack()) router.back()
    else router.replace('/(tabs)/search')
  }

  // Abre la conversación directa en la ruta real y conserva el error si falla el alta.
  function message() {
    if (!profile || startDM.isPending) return
    void hapticTap()
    startDM.mutate(profile.id, {
      onSuccess: (conversationId) =>
        router.push({
          pathname: '/messages/[conversationId]',
          params: { conversationId }
        })
    })
  }

  return (
    <View
      className="flex-1 bg-bg"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right
      }}
    >
      <View className="w-full max-w-[720px] self-center flex-row items-center gap-2 border-b border-border-subtle px-container py-2.5">
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          className="h-11 w-11 items-center justify-center rounded-md hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ChevronLeft size={22} color={c.text} strokeWidth={1.75} />
        </Pressable>
        <Text className="flex-1 font-body-md text-sm text-t2" numberOfLines={1}>
          @{username}
        </Text>
        {profile && !own ? (
          <Pressable
            onPress={() => {
              void hapticTap()
              setMenu(true)
            }}
            accessibilityRole="button"
            accessibilityLabel={t('social.profileOptions')}
            className="h-11 w-11 items-center justify-center rounded-md hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <MoreHorizontal size={22} color={c.text} strokeWidth={1.75} />
          </Pressable>
        ) : null}
      </View>

      {query.isPending ? (
        <View className="w-full max-w-[720px] self-center">
          <ProfileSkeleton />
        </View>
      ) : query.isError ? (
        <ErrorState onRetry={() => void query.refetch()} />
      ) : !profile ? (
        <View className="w-full max-w-[680px] flex-1 self-center justify-center">
          <StateView
            kind="empty"
            title={t('social.unavailable')}
            message={t('social.unavailableHint')}
          />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            width: '100%',
            maxWidth: 720,
            alignSelf: 'center',
            paddingBottom: Math.max(insets.bottom, 24)
          }}
        >
          <IdentityCard user={profile} />
          <View className="gap-3 px-container pb-6">
            {own ? (
              <Button
                label={t('social.openOwnProfile')}
                onPress={() => router.replace('/(tabs)/profile')}
                variant="secondary"
              />
            ) : (
              <>
                <View className="flex-row items-stretch gap-2.5">
                  <View className="flex-1">
                    <FollowButton user={profile} />
                  </View>
                  {visible ? (
                    <View className="flex-[1.25]">
                      <Pressable
                        onPress={message}
                        disabled={startDM.isPending}
                        accessibilityRole="button"
                        accessibilityLabel={t('social.message')}
                        accessibilityState={{
                          disabled: startDM.isPending,
                          busy: startDM.isPending
                        }}
                        className="min-h-12 flex-row items-center justify-center gap-2 rounded-md border border-border-subtle bg-sr px-3 py-3 hover:bg-sh active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <MessageCircle
                          size={17}
                          color={c.text}
                          strokeWidth={1.75}
                        />
                        <Text
                          numberOfLines={1}
                          className="font-body-sb text-[15px] text-text"
                        >
                          {t('social.message')}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
                {startDM.isError ? (
                  <View className="rounded-md bg-error-bg px-3.5 py-2.5">
                    <Text
                      accessibilityRole="alert"
                      className="font-body text-xs text-error"
                    >
                      {t('social.messageError')}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>

          <ProfileStats
            books={profile.books_read_count ?? 0}
            reviews={profile.reviews_count ?? 0}
            followers={profile.followers_count ?? 0}
            following={profile.following_count ?? 0}
            onPressReviews={
              visible
                ? () =>
                    router.push({
                      pathname: '/user-reviews/[username]',
                      params: { username: profile.username }
                    })
                : undefined
            }
            onPressFollowers={
              visible
                ? () =>
                    router.push({
                      pathname: '/followers',
                      params: { username: profile.username, tab: 'followers' }
                    })
                : undefined
            }
            onPressFollowing={
              visible
                ? () =>
                    router.push({
                      pathname: '/followers',
                      params: { username: profile.username, tab: 'following' }
                    })
                : undefined
            }
          />

          {visible ? (
            <>
              <ProfileSectionBoundary
                query={content.recentReads}
                title={t('profile.recentReads')}
              >
                <RecentReads
                  books={content.recentReads.data ?? []}
                  emptyMessage={t('social.noRecentReads')}
                />
              </ProfileSectionBoundary>
              <ProfileSectionBoundary
                query={content.lists}
                title={t('social.publicLists')}
              >
                <ProfileLists
                  lists={(content.lists.data ?? []).filter(
                    (list) => list.visibility === 'public'
                  )}
                  title={t('social.publicLists')}
                  onPress={(list) =>
                    router.push({
                      pathname: '/list/[slug]',
                      params: { slug: list.slug }
                    })
                  }
                />
              </ProfileSectionBoundary>
            </>
          ) : (
            <View className="mx-container border-b border-border-subtle py-2">
              <StateView
                kind="private"
                title={t('social.privateAccount')}
                message={t(
                  query.isFetching
                    ? 'social.checkingAccess'
                    : profile.follow_status === 'pending'
                      ? 'social.pendingHint'
                      : 'social.privateHint'
                )}
              />
            </View>
          )}
        </ScrollView>
      )}

      {menu && profile ? (
        <BottomSheet
          title={t('social.profileOptions')}
          onClose={() => setMenu(false)}
        >
          <View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenu(false)
                setReport(true)
              }}
              className="min-h-12 flex-row items-center gap-3 rounded-md px-2 py-3 hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Flag size={18} color={c.text} strokeWidth={1.7} />
              <Text className="font-body-md text-sm text-text">
                {t('user.reportUser')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenu(false)
                setConfirmBlock(true)
              }}
              className="min-h-12 flex-row items-center gap-3 rounded-md border-t border-border-subtle px-2 py-3 hover:bg-error-bg active:bg-error-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Ban size={18} color={c.error} strokeWidth={1.7} />
              <Text className="font-body-md text-sm text-error">
                {t('user.blockUser')}
              </Text>
            </Pressable>
          </View>
        </BottomSheet>
      ) : null}

      {report && profile ? (
        <ReportSheet
          targetType="user"
          targetId={profile.id}
          targetName={'@' + profile.username}
          onClose={() => setReport(false)}
        />
      ) : null}

      {confirmBlock ? (
        <ConfirmDialog
          title={t('user.blockUser')}
          description={t('social.blockHint')}
          confirmLabel={t('user.blockUser')}
          pending={block.isPending}
          error={block.isError ? t('social.followError') : undefined}
          onClose={() => setConfirmBlock(false)}
          onConfirm={() =>
            block.mutate(undefined, {
              onSuccess: () => {
                setConfirmBlock(false)
                goBack()
              }
            })
          }
        />
      ) : null}
    </View>
  )
}
