import { forwardRef } from 'react'
import type { View } from 'react-native'
import { AuthButton, type AuthButtonProps } from './AuthButton'

// Aplica el tratamiento sólido a la acción principal y conserva sus props de navegación.
export const PrimaryButton = forwardRef<View, AuthButtonProps>(
  function PrimaryButton(props, ref) {
    return <AuthButton {...props} ref={ref} primary />
  }
)
