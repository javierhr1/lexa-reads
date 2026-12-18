import { BookOpen, ChevronRight, Pin } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, View } from 'react-native'
import { BookCover } from '~/components/ui/BookCover'
import type { ListRow } from '~/features/lists/list.queries'
import { hapticTap } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'
import { useColors } from '~/theme/colors'
import { ProfileEmptyState, ProfileSectionHeading } from './ProfileSection'

interface Props {
  lists: ListRow[]
  onNewList?: () => void
  onPress?: (list: ListRow) => void
  onToggleFeatured?: (id: string) => void
  isUpdating?: boolean
  title?: string
}

// Enumera las listas del lector separadas por filetes finos con fijación accesible en perfil.
export function ProfileLists({
  lists,
  onNewList,
  onPress,
  onToggleFeatured,
  isUpdating = false,
  title
}: Props) {
  const c = useColors()
  const { t } = useTranslation()

  // Fija o libera una lista destacada acompañando el gesto con respuesta háptica.
  function handlePin(id: string) {
    if (!onToggleFeatured || isUpdating) return
    void hapticTap()
    onToggleFeatured(id)
  }

  return (
    <View className="px-container pb-8 pt-6">
      <ProfileSectionHeading
        title={title ?? t('profile.myLists')}
        action={lists.length ? t('profile.newList') : undefined}
        onAction={onNewList}
      />
      {!lists.length ? (
        <ProfileEmptyState
          message={onNewList ? t('profile.listsEmpty') : t('profile.noLists')}
          action={t('lists.createList')}
          onAction={onNewList}
        />
      ) : (
        <View>
          {lists.map((list, index) => {
            const isFeatured = list.is_featured ?? false
            const cover = list.preview_books?.find(Boolean)
            return (
              <View
                key={list.id}
                className={cn(
                  'flex-row items-center',
                  index > 0 && 'border-t border-border-subtle'
                )}
              >
                <Pressable
                  onPress={() => onPress?.(list)}
                  disabled={!onPress}
                  accessibilityRole={onPress ? 'button' : 'text'}
                  accessibilityLabel={
                    list.name +
                    ', ' +
                    t('lists.booksCount', { count: list.books_count ?? 0 }) +
                    ', ' +
                    t(
                      list.visibility === 'public'
                        ? 'lists.public'
                        : 'lists.private'
                    )
                  }
                  className="min-w-0 flex-1 flex-row items-center gap-3 rounded-md py-4 hover:bg-sr/50 active:bg-sr focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {cover ? (
                    <BookCover book={cover} width={40} height={60} />
                  ) : (
                    <View className="h-[60px] w-10 items-center justify-center rounded-sm border border-border-subtle bg-sr/60">
                      <BookOpen size={18} color={c.t2} strokeWidth={1.6} />
                    </View>
                  )}
                  <View className="min-w-0 flex-1 gap-1">
                    <Text
                      className="font-body-sb text-sm text-text"
                      numberOfLines={2}
                    >
                      {list.name}
                    </Text>
                    <Text className="font-body text-xs tabular-nums text-t2">
                      {t('lists.booksCount', { count: list.books_count ?? 0 })}{' '}
                      ·{' '}
                      {t(
                        list.visibility === 'public'
                          ? 'lists.public'
                          : 'lists.private'
                      )}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={c.t2} strokeWidth={1.6} />
                </Pressable>
                {onToggleFeatured ? (
                  <Pressable
                    onPress={() => handlePin(list.id)}
                    disabled={isUpdating}
                    accessibilityRole="checkbox"
                    accessibilityLabel={
                      t(isFeatured ? 'lists.unfeature' : 'lists.feature') +
                      ': ' +
                      list.name
                    }
                    accessibilityState={{
                      checked: isFeatured,
                      disabled: isUpdating,
                      busy: isUpdating
                    }}
                    aria-checked={isFeatured}
                    aria-busy={isUpdating}
                    className={cn(
                      'ml-2 h-11 w-11 items-center justify-center rounded-md hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                      isFeatured && 'bg-sr',
                      isUpdating && 'opacity-50'
                    )}
                  >
                    <Pin
                      size={18}
                      color={isFeatured ? c.accentText : c.t2}
                      fill={isFeatured ? c.accentText : 'transparent'}
                      strokeWidth={1.7}
                    />
                  </Pressable>
                ) : null}
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}
