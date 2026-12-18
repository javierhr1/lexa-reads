import { Bell, Mail } from 'lucide-react-native'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '~/components/ui/Button'
import {
  useNotificationPreferences,
  useUpsertNotificationPreferences
} from '~/features/user/hooks/useNotificationPreferences'
import { alpha, rawDark, useColors } from '~/theme/colors'
import { SettingsToggle } from './SettingsToggle'

// Pide consentimiento con preferencias independientes en un diálogo centrado adaptable.
export function ConsentModal() {
  const insets = useSafeAreaInsets()
  const c = useColors()
  const { t } = useTranslation()
  const { data: prefs } = useNotificationPreferences()
  const upsert = useUpsertNotificationPreferences()

  const [pushOn, setPushOn] = useState(true)
  const [emailOn, setEmailOn] = useState(false)

  // Solo mostrar si el registro de preferencias existe y no se ha dado consentimiento.
  if (!prefs || prefs.consent_given_at !== null) return null

  // Persiste las opciones antes de permitir que el diálogo desaparezca.
  function handleSave() {
    upsert.mutate({
      push_new_follower: pushOn,
      push_activity_like: pushOn,
      push_review_like: pushOn,
      push_comment: pushOn,
      push_recommendation: pushOn,
      email_weekly_digest: emailOn,
      markConsent: true
    })
  }

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View
        className="flex-1 items-center justify-center px-4"
        style={{
          backgroundColor: alpha(rawDark.bg, 0.56),
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 16)
        }}
      >
        <View
          accessibilityViewIsModal
          className="max-w-[520px] w-full mx-4 rounded-[20px] bg-surface border border-border-subtle overflow-hidden"
          style={{ maxHeight: '90%' }}
        >
          <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
            <View className="px-6 py-6">
              <Text
                accessibilityRole="header"
                className="font-display-sb text-[24px] leading-[30px] text-text tracking-tight mb-2"
              >
                {t('consent.title')}
              </Text>
              <Text className="font-body text-[15px] leading-[22px] text-t2 mb-6">
                {t('consent.body')}
              </Text>

              {/* Push */}
              <View className="flex-row items-center gap-3.5 py-4 border-t border-b border-border-subtle">
                <View className="w-10 h-10 rounded-[10px] bg-sr border border-border-subtle items-center justify-center">
                  <Bell
                    size={18}
                    color={c.accentText}
                    strokeWidth={1.7}
                    aria-hidden={true}
                  />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="font-body-sb text-[15px] leading-[21px] text-text">
                    {t('consent.pushTitle')}
                  </Text>
                  <Text className="font-body text-[14px] leading-[20px] text-t2 mt-0.5">
                    {t('consent.pushBody')}
                  </Text>
                </View>
                <SettingsToggle
                  label={t('consent.pushTitle')}
                  on={pushOn}
                  onChange={setPushOn}
                  disabled={upsert.isPending}
                />
              </View>

              {/* Email */}
              <View className="flex-row items-center gap-3.5 py-4 border-b border-border-subtle">
                <View className="w-10 h-10 rounded-[10px] bg-sr border border-border-subtle items-center justify-center">
                  <Mail
                    size={18}
                    color={c.accentText}
                    strokeWidth={1.7}
                    aria-hidden={true}
                  />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="font-body-sb text-[15px] leading-[21px] text-text">
                    {t('consent.emailTitle')}
                  </Text>
                  <Text className="font-body text-[14px] leading-[20px] text-t2 mt-0.5">
                    {t('consent.emailBody')}
                  </Text>
                </View>
                <SettingsToggle
                  label={t('consent.emailTitle')}
                  on={emailOn}
                  onChange={setEmailOn}
                  disabled={upsert.isPending}
                />
              </View>

              {upsert.isError && (
                <Text
                  accessibilityRole="alert"
                  className="mt-4 rounded-md bg-error-bg px-3.5 py-2.5 font-body text-[14px] leading-[20px] text-error"
                >
                  {t('consent.saveError')}
                </Text>
              )}

              <View className="mt-6">
                <Button
                  label={t('consent.continue')}
                  onPress={handleSave}
                  loading={upsert.isPending}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
