import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Avatar } from '~/components/ui/Avatar'
import { FollowButton } from './FollowButton'
import type { SearchUser } from '../user.queries'

interface Props {
  user: SearchUser
}

// Presenta cada lector en una fila editorial separada por filetes finos sin tarjetas repetitivas.
export function UserCard({ user }: Props) {
  const router = useRouter()
  const { t } = useTranslation()
  return (
    <View className="gap-1.5 border-b border-border-subtle py-3.5">
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={() => router.push('/user/' + user.username)}
          accessibilityRole="button"
          accessibilityLabel={t('search.openReader', {
            name: user.display_name || user.username
          })}
          className="min-w-0 flex-1 flex-row items-center gap-3 rounded-md py-1 hover:bg-sr/50 active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Avatar
            neutral
            displayName={user.display_name || user.username}
            username={user.username}
            avatarUrl={user.avatar_url}
            size={44}
          />
          <View className="min-w-0 flex-1 gap-0.5">
            <Text
              className="font-body-sb text-[15px] text-text"
              numberOfLines={1}
            >
              {user.display_name || user.username}
            </Text>
            <Text className="font-body text-xs text-t2" numberOfLines={1}>
              @{user.username}
            </Text>
          </View>
        </Pressable>
        <FollowButton user={user} compact />
      </View>
      {user.bio ? (
        <Text
          className="pl-[56px] font-body text-xs leading-5 text-t2"
          numberOfLines={2}
        >
          {user.bio}
        </Text>
      ) : null}
    </View>
  )
}
