import { useRouter } from 'expo-router'
import { Check, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { Avatar } from '~/components/ui/Avatar'
import { Button } from '~/components/ui/Button'
import { hapticTap } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'
import { useColors } from '~/theme/colors'
import { useRespondToFollow } from '../hooks/useRespondToFollow'
import type { PendingRequest } from '../user.queries'
import { ProfileSectionHeading } from './ProfileSection'

// Conserva el estado de guardado y error junto a la solicitud que se está respondiendo.
function RequestRow({
  request,
  isFirst
}: {
  request: PendingRequest
  isFirst: boolean
}) {
  const router = useRouter()
  const c = useColors()
  const { t } = useTranslation()
  const { accept, reject } = useRespondToFollow()
  const busy = accept.isPending || reject.isPending

  // Evita respuestas duplicadas y permite reintentar la misma solicitud después de un fallo.
  function respond(approved: boolean) {
    if (busy) return
    void hapticTap()
    accept.reset()
    reject.reset()
    if (approved) accept.mutate(request.follow_id)
    else reject.mutate(request.follow_id)
  }

  return (
    <View
      className={cn('gap-3 py-4', !isFirst && 'border-t border-border-subtle')}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('search.openReader', {
          name: request.requester.username
        })}
        onPress={() =>
          router.push({
            pathname: '/user/[username]',
            params: { username: request.requester.username }
          })
        }
        className="min-h-12 flex-row items-center gap-3 rounded-md py-1 hover:bg-sr/50 active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <Avatar
          neutral
          displayName={request.requester.display_name}
          username={request.requester.username}
          avatarUrl={request.requester.avatar_url}
          size={44}
        />
        <View className="min-w-0 flex-1">
          <Text
            className="font-body-sb text-[15px] text-text"
            numberOfLines={1}
          >
            {request.requester.display_name || request.requester.username}
          </Text>
          <Text className="font-body text-xs text-t2" numberOfLines={1}>
            @{request.requester.username}
          </Text>
        </View>
      </Pressable>

      <View className="flex-row gap-2.5">
        <View className="flex-1">
          <Button
            label={t('stitch.authUser.accept')}
            onPress={() => respond(true)}
            variant="primary"
            disabled={busy}
            loading={accept.isPending}
            icon={<Check size={17} color={c.onAccent} strokeWidth={2} />}
          />
        </View>
        <View className="flex-1">
          <Button
            label={t('stitch.authUser.reject')}
            onPress={() => respond(false)}
            variant="secondary"
            disabled={busy}
            loading={reject.isPending}
            icon={<X size={17} color={c.text} strokeWidth={2} />}
          />
        </View>
      </View>

      {accept.isError || reject.isError ? (
        <View className="rounded-md bg-error-bg px-3 py-2">
          <Text
            accessibilityRole="alert"
            className="font-body text-xs text-error"
          >
            {t('social.requestError')}
          </Text>
        </View>
      ) : null}
    </View>
  )
}

// Sitúa las solicitudes en el perfil propio, donde se concede o rechaza el acceso a una cuenta privada.
export function FollowRequestsSection({
  requests
}: {
  requests: PendingRequest[]
}) {
  const { t } = useTranslation()
  if (!requests.length) return null
  return (
    <View className="mx-container border-b border-border-subtle py-6">
      <ProfileSectionHeading title={t('profile.followRequests')} />
      <Text className="mb-2 font-body text-xs leading-5 text-t2">
        {t('social.requestsHint')}
      </Text>
      {requests.map((request, index) => (
        <RequestRow
          key={request.follow_id}
          request={request}
          isFirst={index === 0}
        />
      ))}
    </View>
  )
}
