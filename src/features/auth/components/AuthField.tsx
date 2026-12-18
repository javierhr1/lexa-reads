import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  Eye,
  EyeOff,
  User,
  type LucideIcon
} from 'lucide-react-native'
import {
  forwardRef,
  isValidElement,
  useEffect,
  useId,
  useState,
  type ReactElement,
  type ReactNode
} from 'react'
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps
} from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming
} from 'react-native-reanimated'
import { useColors } from '~/theme/colors'
import { authTypography } from '~/theme/typography'
import { hapticSelection } from '../utils/haptics'

type AuthFieldProps = TextInputProps & {
  label: string
  icon?: LucideIcon | ReactElement
  isPassword?: boolean
  trailing?: ReactNode
  error?: string
  helperText?: string
}

// Unifica el foco, el aviso de validación y los controles de contraseña.
export const AuthField = forwardRef<TextInput, AuthFieldProps>(
  function AuthField(
    {
      label,
      icon = User,
      isPassword = false,
      trailing,
      error,
      helperText,
      editable = true,
      autoCapitalize = 'none',
      accessibilityLabel,
      onBlur,
      onFocus,
      ...rest
    },
    ref
  ) {
    const { t } = useTranslation()
    const [focused, setFocused] = useState(false)
    const [visible, setVisible] = useState(false)
    const messageId = useId()
    const c = useColors()
    const reducedMotion = useReducedMotion()
    const nextBorder = error ? c.error : focused ? c.accent : c.controlBorder
    const borderColor = useSharedValue(nextBorder)
    const Icon = isValidElement(icon) ? null : (icon as LucideIcon)
    const VisibilityIcon = visible ? EyeOff : Eye
    const message = error || helperText

    // Transiciona el borde sin cambiar el tamaño del campo.
    useEffect(() => {
      borderColor.value = reducedMotion
        ? nextBorder
        : withTiming(nextBorder, { duration: 150 })
    }, [borderColor, nextBorder, reducedMotion])
    const focusStyle = useAnimatedStyle(() => ({
      borderColor: borderColor.value
    }))

    return (
      <View className="gap-1">
        <Text className="font-auth-body-sb text-auth-label text-text">
          {label}
        </Text>
        <Animated.View
          className="min-h-12 flex-row items-center gap-2.5 rounded-md border-2 bg-surface pl-3"
          style={focusStyle}
        >
          <View
            aria-hidden={true}
            importantForAccessibility="no-hide-descendants"
          >
            {Icon ? (
              <Icon
                size={17}
                color={focused ? c.accent : c.t3}
                aria-hidden={true}
              />
            ) : isValidElement(icon) ? (
              icon
            ) : null}
          </View>
          <TextInput
            {...rest}
            ref={ref}
            className="min-w-0 flex-1 py-2 pr-2 font-auth-body text-text web:outline-none"
            style={[authTypography.input, rest.style]}
            editable={editable}
            placeholderTextColor={c.t3}
            secureTextEntry={isPassword ? !visible : rest.secureTextEntry}
            autoCapitalize={autoCapitalize}
            autoCorrect={false}
            spellCheck={false}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityHint={Platform.OS === 'web' ? undefined : message}
            aria-describedby={message ? messageId : undefined}
            aria-invalid={Boolean(error)}
            onFocus={(event) => {
              setFocused(true)
              onFocus?.(event)
            }}
            onBlur={(event) => {
              setFocused(false)
              onBlur?.(event)
            }}
          />
          {isPassword ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(
                visible
                  ? 'auth.directionA.hideField'
                  : 'auth.directionA.showField',
                { label: label.toLocaleLowerCase() }
              )}
              className="h-11 w-11 items-center justify-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              onPress={() => {
                void hapticSelection()
                setVisible((previous) => !previous)
              }}
            >
              <VisibilityIcon size={18} color={c.t3} aria-hidden={true} />
            </Pressable>
          ) : (
            trailing && <View className="pr-3">{trailing}</View>
          )}
        </Animated.View>
        {message && (
          <View className="flex-row items-start gap-1.5">
            {error && (
              <AlertCircle size={14} color={c.error} aria-hidden={true} />
            )}
            <Text
              nativeID={messageId}
              accessibilityRole={error ? 'alert' : undefined}
              accessibilityLiveRegion={error ? 'polite' : undefined}
              className={`flex-1 font-auth-body text-auth-caption ${error ? 'text-error' : 'text-t2'}`}
            >
              {message}
            </Text>
          </View>
        )}
      </View>
    )
  }
)
