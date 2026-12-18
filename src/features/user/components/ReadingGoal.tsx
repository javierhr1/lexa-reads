import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'
import { ProfileSectionHeading } from './ProfileSection'

interface Props {
  booksRead: number
  goal: number
  goalYear: number
  onEditGoal?: () => void
}

// Presenta la meta anual con acento terracota sobrio y separadores finos, sin cajas decorativas.
export function ReadingGoal({ booksRead, goal, goalYear, onEditGoal }: Props) {
  const { t } = useTranslation()
  const hasGoal = goal > 0
  const pct = hasGoal ? Math.min(Math.max(booksRead / goal, 0), 1) : 0
  const pctLabel = Math.round(pct * 100)
  const remaining = Math.max(0, goal - booksRead)

  return (
    <View className="mx-container border-b border-border-subtle py-6">
      <ProfileSectionHeading
        title={t('goal.metaYear', { year: goalYear })}
        action={t('common.edit')}
        onAction={onEditGoal}
      />
      <View className="flex-row items-baseline justify-between gap-3">
        <Text
          className="font-body-sb text-base text-text tabular-nums"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {hasGoal
            ? t('goal.booksProgress', { count: booksRead, goal })
            : t('goal.noGoal')}
        </Text>
        {hasGoal ? (
          <Text
            className="font-body-sb text-xs text-accent-text tabular-nums"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {pctLabel}%
          </Text>
        ) : null}
      </View>
      {hasGoal ? (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('goal.metaYear', { year: goalYear })}
          accessibilityValue={{ min: 0, max: 100, now: pctLabel }}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pctLabel}
          className="my-3 h-1.5 overflow-hidden rounded-full bg-sr"
        >
          <View
            className="h-full rounded-full bg-accent-solid"
            style={{ width: `${pct * 100}%` }}
          />
        </View>
      ) : null}
      <Text className="mt-1 font-body text-xs leading-5 text-t2">
        {!hasGoal
          ? t('goal.setGoalHint')
          : remaining > 0
            ? t('goal.remaining', { count: remaining })
            : t('goal.done')}
      </Text>
    </View>
  )
}
