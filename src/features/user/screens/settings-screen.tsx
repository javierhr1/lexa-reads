import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Moon,
  Sun
} from 'lucide-react-native'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Avatar } from '~/components/ui/Avatar'
import { Button } from '~/components/ui/Button'
import { useLogout } from '~/features/auth/hooks/useLogout'
import { hapticSelection } from '~/features/auth/utils/haptics'
import { SettingsToggle } from '~/features/user/components/SettingsToggle'
import { useAccountDeletion } from '~/features/user/hooks/useAccountDeletion'
import { useBlockedUsers } from '~/features/user/hooks/useBlockedUsers'
import { useMe } from '~/features/user/hooks/useMe'
import { useReadingGoal } from '~/features/user/hooks/useReadingGoal'
import { useUpdateProfile } from '~/features/user/hooks/useUpdateProfile'
import { useUpdateReadingGoal } from '~/features/user/hooks/useUpdateReadingGoal'
import { type AppLanguage, resolveLanguage, setAppLanguage } from '~/lib/i18n'
import { cn } from '~/lib/utils'
import { type ThemeMode, useThemeStore } from '~/stores/theme.store'
import { useColors } from '~/theme/colors'
import { useExportUserData } from '../hooks/useExportUserData'

// URLs de documentos legales — fuente en public/legal/, publicar en el dominio.
const PRIVACY_URL = 'https://lexareads.app/privacy'
const TERMS_URL = 'https://lexareads.app/terms'
const EULA_URL = 'https://lexareads.app/eula'
const COMMUNITY_URL = 'https://lexareads.app/community'
const OSS_URL = 'https://lexareads.app/licenses'

const THEME_OPTIONS: { mode: ThemeMode; labelKey: string; Icon: typeof Sun }[] =
  [
    { mode: 'light', labelKey: 'settings.themeLight', Icon: Sun },
    { mode: 'system', labelKey: 'settings.themeSystem', Icon: Monitor },
    { mode: 'dark', labelKey: 'settings.themeDark', Icon: Moon }
  ]

const LANGUAGE_OPTIONS: { lang: AppLanguage; labelKey: string }[] = [
  { lang: 'es', labelKey: 'settings.languageEs' },
  { lang: 'en', labelKey: 'settings.languageEn' }
]

// Agrupa filas de ajustes con un título editorial discreto y líneas divisoras finas.
function EditorialSection({
  title,
  children
}: {
  title: string
  children: ReactNode
}) {
  return (
    <View className="mt-8">
      <Text
        accessibilityRole="header"
        className="font-display-md text-[17px] leading-[22px] text-t2 pb-2.5 border-b border-border-subtle"
      >
        {title}
      </Text>
      <View>{children}</View>
    </View>
  )
}

// Presenta una fila arquitectónica sobre la superficie base con área táctil accesible.
function EditorialRow({
  label,
  subtitle,
  trailing,
  onPress,
  danger = false,
  separator = true
}: {
  label: string
  subtitle?: string
  trailing?: ReactNode
  onPress?: () => void
  danger?: boolean
  separator?: boolean
}) {
  const c = useColors()
  const content = (
    <>
      <View className="flex-1 min-w-0">
        <Text
          className={cn(
            'font-body-md text-[15px] leading-[21px]',
            danger ? 'text-error' : 'text-text'
          )}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text className="font-body text-[14px] leading-[20px] text-t2 mt-0.5">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing !== undefined ? (
        trailing
      ) : onPress ? (
        <ChevronRight
          size={18}
          color={danger ? c.error : c.t3}
          strokeWidth={1.6}
          aria-hidden={true}
        />
      ) : null}
    </>
  )

  const rowClassName = cn(
    'min-h-[56px] flex-row items-center gap-4 py-3.5',
    separator && 'border-b border-border-subtle'
  )

  if (!onPress) {
    return <View className={rowClassName}>{content}</View>
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={cn(
        rowClassName,
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
        danger
          ? 'hover:bg-error-bg/60 active:bg-error-bg'
          : 'hover:bg-sr/60 active:bg-sr'
      )}
    >
      {content}
    </Pressable>
  )
}

// Centraliza cuenta, apariencia, idioma, privacidad, legal y acciones críticas del lector.
export default function SettingsScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const c = useColors()
  const { t, i18n } = useTranslation()
  const mode = useThemeStore((s) => s.mode)
  const setMode = useThemeStore((s) => s.setMode)
  const exportData = useExportUserData()

  const { data: me } = useMe()
  const { data: goalData } = useReadingGoal()
  const updateGoal = useUpdateReadingGoal()
  const updateProfile = useUpdateProfile()
  const logout = useLogout()
  const [goalVal, setGoalVal] = useState<number | null>(null)
  const [showGoal, setShowGoal] = useState(false)

  const currentGoal = goalVal ?? goalData?.goal ?? 12
  const goalYear = goalData?.goalYear ?? new Date().getFullYear()
  const privateOn = me?.is_private ?? false
  const [showDelete, setShowDelete] = useState(false)

  const { data: blockedUsers = [] } = useBlockedUsers()
  const {
    request: deletionRequest,
    requestDeletion,
    cancelDeletion
  } = useAccountDeletion()

  const blockedCount = blockedUsers.length
  const activeLanguage = resolveLanguage(i18n.resolvedLanguage ?? i18n.language)
  const appVersion = Constants.expoConfig?.version ?? '1.0.1'

  const scheduledDate = deletionRequest?.scheduled_delete_at
    ? new Date(deletionRequest.scheduled_delete_at).toLocaleDateString(
        activeLanguage,
        {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        }
      )
    : null

  // Permite volver al perfil también cuando Ajustes se abre desde un enlace directo.
  function handleBack() {
    if (router.canGoBack()) router.back()
    else router.replace('/(tabs)/profile')
  }

  // Cambia el tema activo y ofrece respuesta táctil discreta en dispositivos compatibles.
  function handleSelectTheme(nextMode: ThemeMode) {
    if (nextMode === mode) return
    void hapticSelection()
    setMode(nextMode)
  }

  // Aplica y persiste el idioma elegido para actualizar la interfaz al instante.
  function handleSelectLanguage(nextLanguage: AppLanguage) {
    if (nextLanguage === activeLanguage) return
    void hapticSelection()
    void setAppLanguage(nextLanguage)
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
            className="font-display-sb text-[24px] leading-[30px] text-text tracking-tight"
          >
            {t('settings.title')}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 24) + 32
        }}
      >
        <View className="w-full max-w-[680px] self-center px-5">
          {me ? (
            <View className="py-6 border-b border-border-subtle flex-row items-center gap-4">
              <Avatar
                neutral
                displayName={me.display_name}
                username={me.username}
                avatarUrl={me.avatar_url}
                size={52}
              />
              <View className="flex-1 min-w-0 gap-0.5">
                <Text
                  className="font-display-sb text-[20px] leading-[26px] text-text"
                  numberOfLines={1}
                >
                  {me.display_name}
                </Text>
                <Text
                  className="font-body text-[14px] leading-[20px] text-t2"
                  numberOfLines={1}
                >
                  @{me.username}
                </Text>
              </View>
            </View>
          ) : null}

          {/* ── Cuenta ── */}
          <EditorialSection title={t('settings.account')}>
            <EditorialRow
              label={t('settings.editProfile')}
              subtitle={t('settings.editProfileSub')}
              onPress={() => router.push('/edit-profile' as any)}
            />
            <EditorialRow
              label={t('settings.readingGoal')}
              subtitle={t('settings.readingGoalSub', {
                count: currentGoal,
                year: goalYear
              })}
              onPress={() => {
                setGoalVal(goalData?.goal ?? 12)
                setShowGoal((s) => !s)
              }}
              separator={!showGoal}
            />
            {showGoal && (
              <View className="py-5 px-4 bg-sr/60 border-b border-border-subtle">
                <Text className="font-body text-[14px] leading-[20px] text-t2 text-center mb-4">
                  {t('settings.booksToReadIn', { year: goalYear })}
                </Text>
                <View className="flex-row items-center justify-center gap-5 mb-5">
                  <Pressable
                    onPress={() =>
                      setGoalVal((g) => Math.max(1, (g ?? currentGoal) - 5))
                    }
                    accessibilityRole="button"
                    accessibilityLabel={t('settings.reduceGoal')}
                    className="h-12 w-12 rounded-full bg-surface border border-border-subtle items-center justify-center hover:bg-sh active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Text className="text-lg font-body-md text-text">−</Text>
                  </Pressable>
                  <Text className="font-display-sb text-accent-text text-center text-[42px] min-w-[76px] leading-[46px] tabular-nums">
                    {currentGoal}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setGoalVal((g) => Math.min(365, (g ?? currentGoal) + 5))
                    }
                    accessibilityRole="button"
                    accessibilityLabel={t('settings.increaseGoal')}
                    className="h-12 w-12 rounded-full bg-surface border border-border-subtle items-center justify-center hover:bg-sh active:bg-sh focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Text className="text-lg font-body-md text-text">+</Text>
                  </Pressable>
                </View>
                <Button
                  label={t('common.save')}
                  loading={updateGoal.isPending}
                  onPress={() => {
                    updateGoal.mutate(currentGoal, {
                      onSuccess: () => setShowGoal(false)
                    })
                  }}
                />
                {updateGoal.isError && (
                  <Text
                    accessibilityRole="alert"
                    className="mt-3 font-body text-[14px] leading-[20px] text-error text-center"
                  >
                    {t('settings.goalSaveError')}
                  </Text>
                )}
              </View>
            )}
            <EditorialRow
              label={t('settings.changePassword')}
              onPress={() => router.push('/change-password' as any)}
            />
          </EditorialSection>

          {/* ── Apariencia e idioma ── */}
          <EditorialSection title={t('settings.appearance')}>
            <View className="py-4 border-b border-border-subtle">
              <Text className="font-body-md text-[15px] leading-[21px] text-text mb-3">
                {t('settings.theme')}
              </Text>
              <View className="flex-row gap-1 rounded-[12px] border border-border-subtle bg-sr p-1">
                {THEME_OPTIONS.map(({ mode: m, labelKey, Icon }) => {
                  const active = mode === m
                  const label = t(labelKey)
                  return (
                    <Pressable
                      key={m}
                      onPress={() => handleSelectTheme(m)}
                      accessibilityRole="button"
                      accessibilityLabel={t('settings.themeNamed', {
                        name: label
                      })}
                      accessibilityState={{ selected: active }}
                      aria-selected={active}
                      className={cn(
                        'min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-[9px] px-2.5 py-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                        active
                          ? 'bg-surface dark:bg-sh border border-border-subtle'
                          : 'bg-transparent hover:bg-sh/70 active:bg-sh'
                      )}
                    >
                      <Icon
                        size={15}
                        color={active ? c.accentText : c.t2}
                        strokeWidth={1.8}
                        aria-hidden={true}
                      />
                      <Text
                        numberOfLines={1}
                        className={cn(
                          'text-[14px] leading-[18px]',
                          active
                            ? 'font-body-sb text-accent-text'
                            : 'font-body-md text-t2'
                        )}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            <View className="py-4 border-b border-border-subtle">
              <Text className="font-body-md text-[15px] leading-[21px] text-text mb-3">
                {t('settings.language')}
              </Text>
              <View className="flex-row gap-1 rounded-[12px] border border-border-subtle bg-sr p-1">
                {LANGUAGE_OPTIONS.map(({ lang, labelKey }) => {
                  const active = activeLanguage === lang
                  const label = t(labelKey)
                  return (
                    <Pressable
                      key={lang}
                      onPress={() => handleSelectLanguage(lang)}
                      accessibilityRole="button"
                      accessibilityLabel={t('settings.languageNamed', {
                        name: label
                      })}
                      accessibilityState={{ selected: active }}
                      aria-selected={active}
                      className={cn(
                        'min-h-12 flex-1 flex-row items-center justify-center rounded-[9px] px-3 py-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
                        active
                          ? 'bg-surface dark:bg-sh border border-border-subtle'
                          : 'bg-transparent hover:bg-sh/70 active:bg-sh'
                      )}
                    >
                      <Text
                        numberOfLines={1}
                        className={cn(
                          'text-[14px] leading-[18px]',
                          active
                            ? 'font-body-sb text-accent-text'
                            : 'font-body-md text-t2'
                        )}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
          </EditorialSection>

          {/* ── Notificaciones ── */}
          <EditorialSection title={t('settings.notifications')}>
            <EditorialRow
              label={t('settings.manageNotifications')}
              subtitle={t('settings.manageNotificationsSub')}
              onPress={() => router.push('/settings-notifications' as any)}
            />
          </EditorialSection>

          {/* ── Privacidad ── */}
          <EditorialSection title={t('settings.privacy')}>
            <EditorialRow
              label={t('settings.privateAccount')}
              subtitle={
                privateOn ? t('settings.privateOn') : t('settings.privateOff')
              }
              separator={!updateProfile.isError}
              trailing={
                <SettingsToggle
                  label={t('settings.privateAccount')}
                  on={privateOn}
                  onChange={(val) => updateProfile.mutate({ is_private: val })}
                  disabled={updateProfile.isPending || !me}
                />
              }
            />
            {updateProfile.isError && (
              <Text
                accessibilityRole="alert"
                className="pb-3.5 border-b border-border-subtle font-body text-[14px] leading-[20px] text-error"
              >
                {t('settings.privacySaveError')}
              </Text>
            )}
            <EditorialRow
              label={t('settings.blockedUsers')}
              subtitle={
                blockedCount > 0
                  ? t('settings.blockedCount', { count: blockedCount })
                  : t('settings.noBlocked')
              }
              onPress={() => router.push('/blocked-users' as any)}
            />
          </EditorialSection>

          {/* ── Legal ── */}
          <EditorialSection title={t('settings.legal')}>
            <EditorialRow
              label={t('settings.privacyPolicy')}
              onPress={() => Linking.openURL(PRIVACY_URL)}
            />
            <EditorialRow
              label={t('settings.termsOfService')}
              onPress={() => Linking.openURL(TERMS_URL)}
            />
            <EditorialRow
              label={t('settings.eula')}
              onPress={() => Linking.openURL(EULA_URL)}
            />
            <EditorialRow
              label={t('settings.communityGuidelines')}
              onPress={() => Linking.openURL(COMMUNITY_URL)}
            />
            <EditorialRow
              label={t('settings.ossLicenses')}
              onPress={() => Linking.openURL(OSS_URL)}
            />
          </EditorialSection>

          {/* ── Sesión y cuenta ── */}
          <EditorialSection title={t('settings.session')}>
            <EditorialRow
              label={t('settings.exportData')}
              subtitle={t('settings.exportDataSub')}
              onPress={() => exportData.mutate()}
              trailing={
                exportData.isPending ? (
                  <ActivityIndicator size="small" color={c.t2} />
                ) : undefined
              }
            />
            <EditorialRow
              label={t('settings.logout')}
              onPress={() => logout.mutate()}
            />
            <EditorialRow
              label={t('settings.deleteAccount')}
              danger
              onPress={() => setShowDelete((s) => !s)}
              separator={!showDelete}
            />

            {showDelete && (
              <View className="mt-2 mb-3 p-4 rounded-[12px] bg-error-bg border border-error/25 gap-3">
                {deletionRequest ? (
                  <>
                    <Text className="font-body-sb text-[15px] leading-[21px] text-error">
                      {t('settings.deletionScheduled')}
                    </Text>
                    <Text className="font-body text-[14px] leading-[21px] text-t2">
                      {t('settings.deletionScheduledBody', {
                        date: scheduledDate
                      })}
                    </Text>
                    <View className="flex-row gap-2.5 pt-1">
                      <View className="flex-1">
                        <Button
                          label={t('common.close')}
                          variant="secondary"
                          onPress={() => setShowDelete(false)}
                        />
                      </View>
                      <View className="flex-1">
                        <Button
                          label={t('settings.cancelDeletion')}
                          variant="destructive"
                          loading={cancelDeletion.isPending}
                          onPress={() =>
                            cancelDeletion.mutate(deletionRequest.id, {
                              onSuccess: () => setShowDelete(false)
                            })
                          }
                        />
                      </View>
                    </View>
                  </>
                ) : (
                  <>
                    <Text className="font-body-sb text-[15px] leading-[21px] text-error">
                      {t('settings.deleteConfirmTitle')}
                    </Text>
                    <Text className="font-body text-[14px] leading-[21px] text-t2">
                      {t('settings.deleteConfirmBody')}
                    </Text>
                    <View className="flex-row gap-2.5 pt-1">
                      <View className="flex-1">
                        <Button
                          label={t('common.cancel')}
                          variant="secondary"
                          onPress={() => setShowDelete(false)}
                        />
                      </View>
                      <View className="flex-1">
                        <Button
                          label={t('settings.requestDeletion')}
                          variant="destructive"
                          loading={requestDeletion.isPending}
                          onPress={() => requestDeletion.mutate()}
                        />
                      </View>
                    </View>
                  </>
                )}
              </View>
            )}
          </EditorialSection>

          <Text className="font-body text-[14px] leading-[20px] text-t3 text-center pt-10">
            lexa · v{appVersion}
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}
