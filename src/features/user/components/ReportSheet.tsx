import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, Text, TextInput, View } from 'react-native'
import { BottomSheet } from '~/components/ui/BottomSheet'
import { Button } from '~/components/ui/Button'
import { hapticSelection, hapticTap } from '~/features/auth/utils/haptics'
import { useCreateReport } from '~/features/user/hooks/useCreateReport'
import type { ReportTargetType } from '~/features/user/user.queries'
import { cn } from '~/lib/utils'
import { useColors } from '~/theme/colors'

const REASONS: { id: string; labelKey: string }[] = [
  { id: 'spam', labelKey: 'report.reasonSpam' },
  { id: 'inappropriate', labelKey: 'report.reasonInappropriate' },
  { id: 'harassment', labelKey: 'report.reasonHarassment' },
  { id: 'false_info', labelKey: 'report.reasonFalse' },
  { id: 'hate_speech', labelKey: 'report.reasonHate' },
  { id: 'other', labelKey: 'report.reasonOther' }
]

interface Props {
  targetType: ReportTargetType
  targetId: string
  targetName?: string
  onClose: () => void
}

// Reutiliza la hoja compartida para reportar usuarios o contenido conservando el borrador si falla.
export function ReportSheet({
  targetType,
  targetId,
  targetName,
  onClose
}: Props) {
  const c = useColors()
  const { t } = useTranslation()
  const [selected, setSelected] = useState<string | null>(null)
  const [details, setDetails] = useState('')
  const [detailsFocused, setDetailsFocused] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const report = useCreateReport()

  // Envía el reporte y solo muestra confirmación cuando el servidor lo persiste.
  async function handleSubmit() {
    if (!selected || report.isPending) return
    void hapticTap()
    try {
      await report.mutateAsync({
        targetType,
        targetId,
        reason: selected,
        details
      })
      setSubmitted(true)
    } catch {
      // El estado de la mutación muestra el error sin borrar el borrador.
    }
  }

  const title = submitted
    ? t('report.sent')
    : targetType === 'user'
      ? t('report.reportUser')
      : t('report.reportContent')

  return (
    <BottomSheet title={title} onClose={onClose} busy={report.isPending}>
      {submitted ? (
        <View className="gap-4 py-2">
          <Text className="font-body text-sm leading-6 text-t2">
            {t('report.sentBody')}
          </Text>
          <Button
            label={t('common.close')}
            onPress={onClose}
            variant="primary"
          />
        </View>
      ) : (
        <View className="gap-4">
          {targetName ? (
            <Text className="font-body text-sm text-t2">{targetName}</Text>
          ) : null}

          <View>
            <Text className="mb-1 font-body-sb text-xs uppercase tracking-wider text-t2">
              {t('report.reason')}
            </Text>
            {REASONS.map((r) => {
              const active = selected === r.id
              return (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    void hapticSelection()
                    setSelected(r.id)
                  }}
                  disabled={report.isPending}
                  accessibilityRole="radio"
                  accessibilityLabel={t(r.labelKey)}
                  accessibilityState={{
                    selected: active,
                    disabled: report.isPending
                  }}
                  className="min-h-12 flex-row items-center gap-3 border-b border-border-subtle py-3 hover:bg-sr/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <View
                    className="h-[18px] w-[18px] items-center justify-center rounded-full border-2"
                    style={{
                      borderColor: active ? c.accentSolid : c.controlBorder
                    }}
                  >
                    {active ? (
                      <View
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: c.accentSolid }}
                      />
                    ) : null}
                  </View>
                  <Text className="flex-1 font-body text-sm text-text">
                    {t(r.labelKey)}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          <View className="gap-2">
            <Text className="font-body-sb text-xs uppercase tracking-wider text-t2">
              {t('report.details')}
            </Text>
            <TextInput
              value={details}
              onChangeText={setDetails}
              placeholder={t('report.detailsPlaceholder')}
              placeholderTextColor={c.t3}
              selectionColor={c.accent}
              editable={!report.isPending}
              multiline
              numberOfLines={3}
              maxLength={1000}
              onFocus={() => setDetailsFocused(true)}
              onBlur={() => setDetailsFocused(false)}
              className={cn(
                'min-h-[84px] rounded-md border bg-bg px-3.5 py-3 font-body text-sm text-text web:outline-none',
                detailsFocused ? 'border-accent' : 'border-control-border'
              )}
              style={[
                { textAlignVertical: 'top' },
                detailsFocused
                  ? { boxShadow: `0 0 0 2px ${c.accent}` }
                  : undefined
              ]}
            />
          </View>

          {report.isError ? (
            <View className="rounded-md bg-error-bg px-3.5 py-2.5">
              <Text
                accessibilityRole="alert"
                className="font-body text-xs text-error"
              >
                {t('report.submitError')}
              </Text>
            </View>
          ) : null}

          <View className="flex-row gap-2.5 pt-1">
            <View className="flex-1">
              <Button
                label={t('common.cancel')}
                onPress={onClose}
                variant="secondary"
                disabled={report.isPending}
              />
            </View>
            <View className="flex-1">
              <Button
                label={t('report.submit')}
                onPress={() => void handleSubmit()}
                variant="primary"
                disabled={!selected}
                loading={report.isPending}
              />
            </View>
          </View>
        </View>
      )}
    </BottomSheet>
  )
}
