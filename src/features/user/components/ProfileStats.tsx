import { useTranslation } from 'react-i18next'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { cn } from '~/lib/utils'

interface Props {
  books: number
  reviews: number
  followers: number
  following: number
  onPressBooks?: () => void
  onPressReviews?: () => void
  onPressFollowers?: () => void
  onPressFollowing?: () => void
}

// Presenta las métricas en una tira editorial con filetes finos y cifras tabulares.
export function ProfileStats({
  books,
  reviews,
  followers,
  following,
  onPressBooks,
  onPressReviews,
  onPressFollowers,
  onPressFollowing
}: Props) {
  const { t, i18n } = useTranslation()
  const { width, fontScale } = useWindowDimensions()
  const columns = Math.min(width, 720) / fontScale < 360 ? 2 : 4
  const stats = [
    { label: t('profile.statBooks'), value: books, onPress: onPressBooks },
    {
      label: t('profile.statReviews'),
      value: reviews,
      onPress: onPressReviews
    },
    {
      label: t('profile.statFollowers'),
      value: followers,
      onPress: onPressFollowers
    },
    {
      label: t('profile.statFollowing'),
      value: following,
      onPress: onPressFollowing
    }
  ]

  return (
    <View className="mx-container flex-row flex-wrap border-y border-border-subtle">
      {stats.map(({ label, value, onPress }, index) => {
        const hasRightRule = (index + 1) % columns !== 0
        const hasBottomRule = columns === 2 && index < 2
        return (
          <Pressable
            key={label}
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole={onPress ? 'button' : 'text'}
            accessibilityLabel={
              value.toLocaleString(i18n.language) + ' ' + label
            }
            className={cn(
              'min-h-14 items-center justify-center gap-0.5 px-1.5 py-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
              hasRightRule && 'border-r border-border-subtle',
              hasBottomRule && 'border-b border-border-subtle',
              onPress && 'hover:bg-sr/60 active:bg-sr'
            )}
            style={{ width: `${100 / columns}%` }}
          >
            <Text
              className="font-display-sb text-[22px] leading-[26px] text-text tabular-nums"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {Intl.NumberFormat(i18n.language, {
                notation: value >= 10000 ? 'compact' : 'standard',
                maximumFractionDigits: 1
              }).format(value)}
            </Text>
            <Text className="text-center font-body text-xs text-t2">
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
