import { Stack } from 'expo-router'
import { useColors } from '~/theme/colors'

// Mantiene el mismo fondo durante las transiciones entre rutas de acceso.
export default function AuthLayout() {
  const c = useColors()
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.bg }
      }}
    />
  )
}
