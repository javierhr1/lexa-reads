import { useRouter } from 'expo-router'
import { ChevronLeft } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar } from '~/components/ui/Avatar'
import { ProfileFormFields } from '../components/ProfileFormFields'
import { normalizeProfileGenres } from '../profile-genres'
import { useColors } from '~/theme/colors'
import { useMe } from '~/features/user/hooks/useMe'
import { useUpdateProfile } from '~/features/user/hooks/useUpdateProfile'

// Edita los campos reales del perfil en ruta completa y conserva el borrador mientras se guarda.
export default function EditProfileScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const c = useColors()
  const { t } = useTranslation()
  const { data: me } = useMe()
  const { mutate: updateProfile, isPending, isError } = useUpdateProfile()

  const hydratedUser = useRef<string | null>(null)

  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [selectedGenres, setSelectedGenres] = useState<string[]>([])
  const [isPrivate, setIsPrivate] = useState(false)

  useEffect(() => {
    if (!me || hydratedUser.current === me.id) return
    hydratedUser.current = me.id
    setName(me.display_name)
    setBio(me.bio ?? '')
    setSelectedGenres(normalizeProfileGenres(me.favorite_genres))
    setIsPrivate(me.is_private ?? false)
  }, [me])

  const canSave = !!me && name.trim().length >= 2 && !isPending

  // Alterna un identificador canónico sin guardar etiquetas traducidas.
  function toggleGenre(genre: string) {
    setSelectedGenres((prev) =>
      prev.includes(genre)
        ? prev.filter((item) => item !== genre)
        : [...prev, genre]
    )
  }

  // Regresa al destino anterior o al perfil propio cuando se accede por enlace directo.
  function goBack() {
    if (router.canGoBack()) router.back()
    else router.replace('/(tabs)/profile')
  }

  // Guarda la identidad y privacidad antes de volver al perfil.
  function handleSave() {
    if (!canSave) return
    updateProfile(
      {
        display_name: name.trim(),
        bio: bio.trim() || null,
        favorite_genres: selectedGenres.length > 0 ? selectedGenres : null,
        is_private: isPrivate
      },
      { onSuccess: goBack }
    )
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-bg"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right
      }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="w-full max-w-[680px] self-center flex-row items-center gap-2 border-b border-border-subtle px-container py-3">
        <Pressable
          className="h-11 w-11 items-center justify-center rounded-md hover:bg-sr active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={goBack}
        >
          <ChevronLeft size={22} color={c.text} strokeWidth={1.75} />
        </Pressable>
        <Text
          accessibilityRole="header"
          className="flex-1 font-display-sb text-[26px] leading-[32px] tracking-[-0.02em] text-text"
        >
          {t('editProfile.title')}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 24) + 24,
          width: '100%',
          maxWidth: 680,
          alignSelf: 'center'
        }}
      >
        {me ? (
          <View className="mx-container flex-row items-center gap-4 border-b border-border-subtle py-6">
            <Avatar
              displayName={name || me.display_name}
              username={me.username}
              avatarUrl={me.avatar_url}
              size={72}
              neutral
            />
            <View className="min-w-0 flex-1 gap-0.5">
              <Text
                numberOfLines={1}
                className="font-display-sb text-[24px] leading-[30px] tracking-[-0.02em] text-text"
              >
                {name.trim() || me.display_name || me.username}
              </Text>
              <Text numberOfLines={1} className="font-body text-sm text-t2">
                @{me.username}
              </Text>
            </View>
          </View>
        ) : null}

        <View className="px-container pt-6">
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
            privacyHint={t('editProfile.privateAccountSub')}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
