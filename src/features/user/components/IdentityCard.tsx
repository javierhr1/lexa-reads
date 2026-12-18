import { Lock, Pencil } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { Avatar } from '~/components/ui/Avatar'
import { hapticTap } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'
import { useColors } from '~/theme/colors'
import type { UserProfile } from '~/types/user'
import { normalizeProfileGenres } from '../profile-genres'

interface Props {
  user: UserProfile
  onEditPress?: () => void
}

// Presenta la ficha editorial del lector (Ex-Libris) sin cajas pesadas, en perfil propio y público.
export function IdentityCard({ user, onEditPress }: Props) {
  const { t } = useTranslation()
  const c = useColors()
  const centered = !onEditPress
  const genres = normalizeProfileGenres(user.favorite_genres)

  // Acompaña la apertura del editor con respuesta háptica sutil.
  function handleEditPress() {
    if (!onEditPress) return
    void hapticTap()
    onEditPress()
  }

  return (
    <View
      className={cn('gap-4 px-container pb-6 pt-6', centered && 'items-center')}
    >
      <View
        className={cn(
          'gap-4',
          centered ? 'w-full items-center' : 'flex-row items-start'
        )}
      >
        <View className="rounded-full border border-border-subtle bg-surface p-1">
          <Avatar
            displayName={user.display_name || user.username}
            username={user.username}
            avatarUrl={user.avatar_url}
            size={centered ? 88 : 76}
            neutral
          />
        </View>
        <View
          className={cn(
            'min-w-0 gap-1 pt-1',
            centered ? 'items-center' : 'flex-1'
          )}
        >
          <Text
            selectable
            className={cn(
              'font-display-sb text-[26px] leading-[32px] tracking-[-0.02em] text-text',
              centered && 'text-center'
            )}
          >
            {user.display_name || user.username}
          </Text>
          <View
            className={cn(
              centered
                ? 'flex-row flex-wrap items-center justify-center gap-x-2 gap-y-1'
                : 'gap-1'
            )}
          >
            <Text selectable className="font-body text-sm text-t2">
              @{user.username}
            </Text>
            {centered ? (
              <Text aria-hidden className="font-body text-xs text-t3">
                ·
              </Text>
            ) : null}
            <View className="flex-row items-center gap-1">
              {user.is_private ? (
                <Lock size={13} color={c.t2} aria-hidden />
              ) : null}
              <Text className="font-body text-xs text-t2">
                {t(
                  user.is_private
                    ? 'social.privateAccount'
                    : 'social.publicAccount'
                )}
              </Text>
            </View>
          </View>
        </View>
        {onEditPress ? (
          <Pressable
            onPress={handleEditPress}
            accessibilityRole="button"
            accessibilityLabel={t('editProfile.title')}
            className="h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Pencil size={17} color={c.text} strokeWidth={1.7} />
          </Pressable>
        ) : null}
      </View>

      {user.bio ? (
        <Text
          selectable
          className={cn(
            'max-w-[560px] font-body text-[15px] leading-[24px] text-text',
            centered && 'text-center'
          )}
        >
          {user.bio}
        </Text>
      ) : null}

      {genres.length ? (
        <View
          className={cn(
            'flex-row flex-wrap gap-2',
            centered && 'justify-center'
          )}
          accessibilityLabel={t('editProfile.favoriteGenres')}
        >
          {genres.map((genre) => (
            <View
              key={genre}
              className="rounded-full border border-border-subtle bg-sr/70 px-3 py-1"
            >
              <Text className="font-body-md text-xs text-t2">
                {t(`profileGenres.${genre}`, { defaultValue: genre })}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
