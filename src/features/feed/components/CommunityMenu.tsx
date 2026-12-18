import { useState } from 'react'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View
} from 'react-native'
import { ChevronDown, MessageCircle, Users, X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useColors } from '~/theme/colors'

const focus =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'
const destinations = [
  { path: '/clubs', icon: Users, label: 'clubs', hint: 'clubsHint' },
  {
    path: '/messages',
    icon: MessageCircle,
    label: 'messages',
    hint: 'messagesHint'
  }
] as const

// Agrupa los destinos de comunidad en un menú móvil que puede abrirse sobre la pantalla.
export function CommunityMenu() {
  const [open, setOpen] = useState(false)
  const c = useColors()
  const router = useRouter()
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()

  // Cierra el menú antes de abrir el destino.
  function navigate(path: '/clubs' | '/messages') {
    setOpen(false)
    router.push(path)
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('communityMenu.title')}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        className={`min-h-10 shrink flex-row items-center gap-1.5 rounded-full border border-border-subtle bg-sr px-3.5 py-1.5 ${focus}`}
      >
        <Users size={18} color={c.text} />
        <Text className="shrink font-body-sb text-sm text-text">
          {t('communityMenu.title')}
        </Text>
        <ChevronDown size={16} color={c.t2} />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
      >
        <View className="flex-1">
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={() => setOpen(false)}
            className="absolute inset-0 bg-black/30"
          />
          <View
            accessibilityViewIsModal
            className="mx-container self-end gap-1 rounded-[16px] border border-border-subtle bg-surface p-3"
            style={{
              marginTop: insets.top + 64,
              width: Math.min(288, Math.max(0, width - 32)),
              maxHeight: Math.max(0, height - insets.top - insets.bottom - 80),
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)'
            }}
          >
            <View className="flex-row items-center">
              <Text
                accessibilityRole="header"
                className="flex-1 pl-3 font-display-sb text-lg text-text"
              >
                {t('communityMenu.title')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={() => setOpen(false)}
                className={`h-11 w-11 items-center justify-center rounded-md hover:bg-sr active:bg-sr ${focus}`}
              >
                <X size={20} color={c.text} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="gap-1"
            >
              {destinations.map(({ path, icon: Icon, label, hint }) => (
                <Pressable
                  key={path}
                  onPress={() => navigate(path)}
                  accessibilityRole="button"
                  className={`min-h-16 flex-row items-center gap-3 rounded-md p-3 hover:bg-sr active:bg-sr ${focus}`}
                >
                  <Icon size={22} color={c.text} />
                  <View className="flex-1 gap-1">
                    <Text className="font-body-sb text-base text-text">
                      {t(`communityMenu.${label}`)}
                    </Text>
                    <Text className="font-body text-sm text-t2">
                      {t(`communityMenu.${hint}`)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  )
}
