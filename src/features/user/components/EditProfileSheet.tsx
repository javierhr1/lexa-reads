import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'
import { Avatar } from '~/components/ui/Avatar'
import { BottomSheet } from '~/components/ui/BottomSheet'
import type { UserProfile } from '~/types/user'
import { useUpdateProfile } from '../hooks/useUpdateProfile'
import { normalizeProfileGenres } from '../profile-genres'
import { ProfileFormFields } from './ProfileFormFields'

interface Props {
  user: UserProfile
  onClose: () => void
}

// Edita identidad, gustos y privacidad dentro de la hoja compartida sin perder el borrador ante errores.
export function EditProfileSheet({ user, onClose }: Props) {
  const { t } = useTranslation()
  const { mutate: updateProfile, isPending, isError } = useUpdateProfile()
  const [name, setName] = useState(user.display_name)
  const [bio, setBio] = useState(user.bio ?? '')
  const [isPrivate, setIsPrivate] = useState(user.is_private ?? false)
  const [selectedGenres, setSelectedGenres] = useState<string[]>(
    normalizeProfileGenres(user.favorite_genres)
  )
  const canSave = name.trim().length >= 2 && !isPending

  // Alterna un identificador canónico de género sin duplicar entradas.
  function toggleGenre(genre: string) {
    setSelectedGenres((prev) =>
      prev.includes(genre)
        ? prev.filter((item) => item !== genre)
        : [...prev, genre]
    )
  }

  // Envía los campos editados y cierra únicamente después de confirmar el guardado.
  function handleSave() {
    if (!canSave) return
    updateProfile(
      {
        display_name: name.trim(),
        bio: bio.trim() || null,
        favorite_genres: selectedGenres.length ? selectedGenres : null,
        is_private: isPrivate
      },
      { onSuccess: onClose }
    )
  }

  return (
    <BottomSheet
      title={t('editProfile.title')}
      onClose={onClose}
      busy={isPending}
    >
      <View className="flex-row items-center gap-3 border-b border-border-subtle pb-4">
        <Avatar
          displayName={name || user.display_name}
          username={user.username}
          avatarUrl={user.avatar_url}
          size={52}
          neutral
        />
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} className="font-display-sb text-lg text-text">
            {name.trim() || user.display_name || user.username}
          </Text>
          <Text numberOfLines={1} className="font-body text-xs text-t2">
            @{user.username}
          </Text>
        </View>
      </View>

      <ProfileFormFields
        name={name}
        onChangeName={setName}
        bio={bio}
        onChangeBio={setBio}
        selectedGenres={selectedGenres}
        onToggleGenre={toggleGenre}
        isPrivate={isPrivate}
        onChangePrivate={setIsPrivate}
        isPending={isPending}
        isError={isError}
        canSave={canSave}
        onSave={handleSave}
      />
    </BottomSheet>
  )
}
