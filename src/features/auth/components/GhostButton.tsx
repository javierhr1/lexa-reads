import { forwardRef } from 'react'
import type { View } from 'react-native'
import { AuthButton, type AuthButtonProps } from './AuthButton'

// Aplica el tratamiento de borde a una acción secundaria.
export const GhostButton = forwardRef<View, AuthButtonProps>(
  function GhostButton(props, ref) {
    return <AuthButton {...props} ref={ref} />
  }
)
