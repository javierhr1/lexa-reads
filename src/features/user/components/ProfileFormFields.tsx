import { Check } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Switch, Text, TextInput, View } from 'react-native'
import { Button } from '~/components/ui/Button'
import { hapticSelection, hapticTap } from '~/features/auth/utils/haptics'
import { cn } from '~/lib/utils'
import { useColors } from '~/theme/colors'
import { PROFILE_GENRES } from '../profile-genres'

export interface ProfileFormFieldsProps {
  name: string
  onChangeName: (value: string) => void
  bio: string
  onChangeBio: (value: string) => void
  selectedGenres: string[]
  onToggleGenre: (genre: string) => void
  isPrivate: boolean
  onChangePrivate: (value: boolean) => void
  isPending: boolean
  isError: boolean
  canSave: boolean
  onSave: () => void
  privacyHint?: string
}

// Comparte campos, validación visual y guardado entre la hoja modal y la pantalla completa de edición.
export function ProfileFormFields({
  name,
  onChangeName,
  bio,
  onChangeBio,
  selectedGenres,
  onToggleGenre,
  isPrivate,
  onChangePrivate,
  isPending,
  isError,
  canSave,
  onSave,
  privacyHint
}: ProfileFormFieldsProps) {
  const c = useColors()
  const { t } = useTranslation()
  const [focusedField, setFocusedField] = useState<'name' | 'bio' | null>(null)
  const genres = Array.from(new Set([...PROFILE_GENRES, ...selectedGenres]))

  // Alterna un género con respuesta háptica sutil sin perder la selección existente.
  function handleToggleGenre(genre: string) {
    void hapticSelection()
    onToggleGenre(genre)
  }

  // Confirma el guardado desde el formulario compartido con retroalimentación táctil.
  function handleSavePress() {
    void hapticTap()
    onSave()
  }

  return (
    <View className="gap-6">
      <View className="gap-2">
        <Text
          nativeID="profile-name-label"
          className="font-body-sb text-sm text-text"
        >
          {t('editProfile.name')}
        </Text>
        <TextInput
          value={name}
          onChangeText={onChangeName}
          maxLength={50}
          editable={!isPending}
          accessibilityLabel={t('editProfile.name')}
          accessibilityLabelledBy="profile-name-label"
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
          onFocus={() => setFocusedField('name')}
          onBlur={() => setFocusedField(null)}
          placeholderTextColor={c.t3}
          selectionColor={c.accent}
          className={cn(
            'min-h-12 rounded-md border bg-surface px-3.5 py-3 font-body text-base text-text web:outline-none',
            focusedField === 'name' ? 'border-accent' : 'border-control-border'
          )}
          style={
            focusedField === 'name'
              ? { boxShadow: `0 0 0 2px ${c.accent}` }
              : undefined
          }
        />
      </View>

      <View className="gap-2">
        <Text
          nativeID="profile-bio-label"
          className="font-body-sb text-sm text-text"
        >
          {t('editProfile.bio')}
        </Text>
        <TextInput
          value={bio}
          onChangeText={onChangeBio}
          multiline
          numberOfLines={3}
          maxLength={300}
          editable={!isPending}
          accessibilityLabel={t('editProfile.bio')}
          accessibilityLabelledBy="profile-bio-label"
          placeholder={t('editProfile.bioPlaceholder')}
          placeholderTextColor={c.t3}
          selectionColor={c.accent}
          onFocus={() => setFocusedField('bio')}
          onBlur={() => setFocusedField(null)}
          className={cn(
            'min-h-[112px] rounded-md border bg-surface px-3.5 py-3 font-body text-base leading-[22px] text-text web:outline-none',
            focusedField === 'bio' ? 'border-accent' : 'border-control-border'
          )}
          style={[
            { textAlignVertical: 'top' },
            focusedField === 'bio'
              ? { boxShadow: `0 0 0 2px ${c.accent}` }
              : undefined
          ]}
        />
        <Text className="text-right font-body text-xs tabular-nums text-t2">
          {bio.length}/300
        </Text>
      </View>

      <View className="gap-3">
        <Text className="font-body-sb text-sm text-text">
          {t('editProfile.favoriteGenres')}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {genres.map((genre) => {
            const active = selectedGenres.includes(genre)
            const label = t(`profileGenres.${genre}`, { defaultValue: genre })
            return (
              <Pressable
                key={genre}
                disabled={isPending}
                onPress={() => handleToggleGenre(genre)}
                accessibilityRole="checkbox"
                accessibilityLabel={label}
                accessibilityState={{
                  checked: active,
                  disabled: isPending
                }}
                aria-checked={active}
                aria-disabled={isPending}
                className={cn(
                  'min-h-11 flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                  active
                    ? 'border-accent-solid bg-accent-solid'
                    : 'border-control-border bg-surface hover:bg-sr active:bg-sh',
                  isPending && 'opacity-50'
                )}
              >
                {active ? (
                  <Check size={15} color={c.onAccent} strokeWidth={2} />
                ) : null}
                <Text
                  className={cn(
                    'text-[13.5px]',
                    active
                      ? 'font-body-sb text-on-accent'
                      : 'font-body-md text-text'
                  )}
                >
                  {label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View className="gap-2 border-y border-border-subtle py-4">
        <View className="min-h-11 flex-row items-center justify-between gap-3">
          <Text className="flex-1 font-body-sb text-sm text-text">
            {t('editProfile.privateAccount')}
          </Text>
          <Switch
            value={isPrivate}
            onValueChange={onChangePrivate}
            disabled={isPending}
            accessibilityLabel={t('editProfile.privateAccount')}
            trackColor={{ false: c.sh, true: c.accentSolid }}
            thumbColor={c.surface}
            {...({ activeThumbColor: c.surface } as Record<string, string>)}
          />
        </View>
        <Text className="font-body text-xs leading-5 text-t2">
          {privacyHint ?? t('social.privacyHint')}
        </Text>
      </View>

      {isError ? (
        <View className="rounded-md bg-error-bg px-3.5 py-3">
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            className="font-body text-sm text-error"
          >
            {t('editProfile.saveError')}
          </Text>
        </View>
      ) : null}

      <Button
        label={t('common.saveChanges')}
        onPress={handleSavePress}
        disabled={!canSave}
        loading={isPending}
        variant="primary"
      />
    </View>
  )
}
