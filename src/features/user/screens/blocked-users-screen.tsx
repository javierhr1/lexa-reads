import { FlashList } from '@shopify/flash-list'
import { useRouter } from 'expo-router'
import { ChevronLeft } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar } from '~/components/ui/Avatar'
import { Button } from '~/components/ui/Button'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import { ListSkeleton } from '~/components/ui/ListSkeleton'
import { StateView } from '~/components/ui/StateView'
import { useBlockedUsers } from '~/features/user/hooks/useBlockedUsers'
import { useBlockUser } from '~/features/user/hooks/useBlockUser'
import type { BlockedUser } from '~/features/user/user.queries'
import { useColors } from '~/theme/colors'

// Presenta una fila de usuario bloqueado separada por una línea fina y acción de desbloqueo.
function BlockedUserRow({
  item,
  onRequestUnblock
}: {
  item: BlockedUser
  onRequestUnblock: (user: BlockedUser) => void
}) {
  const { t } = useTranslation()
  const displayName = item.blocked.display_name ?? item.blocked.username

  return (
    <View className="flex-row items-center gap-3.5 px-5 py-4 border-b border-border-subtle">
      <Avatar
        neutral
        displayName={displayName}
        username={item.blocked.username}
        avatarUrl={item.blocked.avatar_url ?? undefined}
        size={44}
      />

      <View className="flex-1 min-w-0">
        <Text
          className="font-body-sb text-[15px] leading-[21px] text-text"
          numberOfLines={1}
        >
          {displayName}
        </Text>
        <Text
          className="font-body text-[14px] leading-[20px] text-t2 mt-0.5"
          numberOfLines={1}
        >
          @{item.blocked.username}
        </Text>
      </View>

      <Button
        label={t('blocked.unblock')}
        variant="secondary"
        onPress={() => onRequestUnblock(item)}
      />
    </View>
  )
}

// Confirma el desbloqueo con ConfirmDialog multiplataforma y mantiene el error visible si falla.
function UnblockConfirmDialog({
  user,
  onClose
}: {
  user: BlockedUser
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { unblock } = useBlockUser(user.blocked.id, user.blocked.username)

  return (
    <ConfirmDialog
      title={t('blocked.unblockTitle')}
      description={t('blocked.unblockConfirm', {
        username: user.blocked.username
      })}
      confirmLabel={t('blocked.unblock')}
      pending={unblock.isPending}
      error={unblock.isError ? t('common.unexpectedError') : undefined}
      onConfirm={() => unblock.mutate(undefined, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

// Presenta la lista protegida por RLS con estados claros de carga, error y vacío.
export default function BlockedUsersScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const c = useColors()
  const { t } = useTranslation()
  const { data: blocked = [], isLoading, isError, refetch } = useBlockedUsers()
  const [selectedUser, setSelectedUser] = useState<BlockedUser | null>(null)

  // Vuelve a Ajustes también cuando la pantalla se abre directamente por URL.
  function handleBack() {
    if (router.canGoBack()) router.back()
    else router.replace('/settings')
  }

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <View className="border-b border-border-subtle bg-bg">
        <View className="w-full max-w-[680px] self-center flex-row items-center gap-2 px-4 py-2.5">
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            className="h-11 w-11 -ml-1.5 items-center justify-center rounded-md hover:bg-sr active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeft
              size={22}
              color={c.text}
              strokeWidth={1.7}
              aria-hidden={true}
            />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="font-display-sb text-[24px] leading-[30px] text-text tracking-tight flex-1"
          >
            {t('blocked.title')}
          </Text>
        </View>
      </View>

      <View className="flex-1 w-full max-w-[680px] self-center">
        {isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <View className="flex-1 justify-center">
            <StateView
              kind="error"
              title={t('blocked.loadError')}
              message={t('communityStates.retryHint')}
              action={{
                label: t('common.retry'),
                onPress: () => void refetch()
              }}
            />
          </View>
        ) : blocked.length === 0 ? (
          <View className="flex-1 justify-center">
            <StateView
              kind="empty"
              title={t('blocked.empty')}
              message={t('blocked.emptyBody')}
            />
          </View>
        ) : (
          <FlashList
            data={blocked}
            renderItem={({ item }) => (
              <BlockedUserRow item={item} onRequestUnblock={setSelectedUser} />
            )}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View className="px-5 pt-5 pb-4 border-b border-border-subtle gap-1.5">
                <Text className="font-body-md text-[14px] leading-[20px] text-text">
                  {t('blocked.count', { count: blocked.length })}
                </Text>
                <Text className="font-body text-[14px] leading-[21px] text-t2">
                  {t('blocked.emptyBody')}
                </Text>
              </View>
            }
            contentContainerStyle={{
              paddingBottom: Math.max(insets.bottom, 24) + 16
            }}
          />
        )}
      </View>

      {selectedUser && (
        <UnblockConfirmDialog
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </View>
  )
}
