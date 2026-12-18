import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { hapticTap } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'
import { useAuthStore } from '~/stores/auth.store'
import { useFollow } from '../hooks/useFollow'
import { useProfile } from '../hooks/useProfile'

// Comparte seguimiento persistido, confirmación y contraste WCAG AA entre perfiles y listados.
export function FollowButton({
  user,
  compact = false
}: {
  user: { id: string; username: string; is_private: boolean | null }
  compact?: boolean
}) {
  const { t } = useTranslation()
  const own = useAuthStore((s) => s.user?.id === user.id)
  const profile = useProfile(own ? '' : user.username)
  const { follow, unfollow, busy } = useFollow(user.id, user.username)
  const [confirm, setConfirm] = useState(false)
  const status = profile.data?.follow_status
  if (own) return null

  const disabled =
    busy || profile.isPending || (!profile.data && !profile.isError)
  const isPrimary = !status && !profile.isError

  // Espera la relación persistida y pide confirmación antes de dejar de seguir.
  function changeFollow() {
    if (busy) return
    void hapticTap()
    follow.reset()
    unfollow.reset()
    if (profile.isError) {
      void profile.refetch()
      return
    }
    if (!profile.data) return
    if (status === 'accepted') setConfirm(true)
    else if (status === 'pending') unfollow.mutate()
    else follow.mutate()
  }

  const label = t(
    busy
      ? 'common.loading'
      : profile.isError
        ? 'common.retry'
        : status === 'accepted'
          ? 'common.following'
          : status === 'pending'
            ? 'social.cancelRequest'
            : user.is_private
              ? 'social.requestFollow'
              : 'common.follow'
  )

  return (
    <View className="gap-2">
      <Pressable
        onPress={changeFollow}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, busy }}
        className={cn(
          'items-center justify-center rounded-md active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          compact ? 'min-h-11 px-3.5 py-2' : 'min-h-12 px-4 py-3',
          disabled
            ? 'bg-sh'
            : isPrimary
              ? 'bg-accent-solid'
              : 'border border-border-subtle bg-sr hover:bg-sh'
        )}
      >
        <Text
          numberOfLines={1}
          className={cn(
            'font-body-sb',
            compact ? 'text-[13.5px]' : 'text-[15px]',
            disabled ? 'text-t2' : isPrimary ? 'text-on-accent' : 'text-text'
          )}
        >
          {label}
        </Text>
      </Pressable>

      {!confirm && (follow.isError || unfollow.isError) ? (
        <View className="rounded-md bg-error-bg px-3 py-2">
          <Text
            accessibilityRole="alert"
            className="font-body text-xs text-error"
          >
            {t('social.followError')}
          </Text>
        </View>
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={t('social.unfollowTitle', { username: user.username })}
          description={t(
            user.is_private
              ? 'social.unfollowPrivateHint'
              : 'social.unfollowHint'
          )}
          confirmLabel={t('social.unfollow')}
          pending={busy}
          error={unfollow.isError ? t('social.followError') : undefined}
          onConfirm={() =>
            unfollow.mutate(undefined, { onSuccess: () => setConfirm(false) })
          }
          onClose={() => setConfirm(false)}
        />
      ) : null}
    </View>
  )
}
