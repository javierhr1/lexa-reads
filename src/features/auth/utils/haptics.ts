import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

// Mantiene la interacción disponible cuando el dispositivo no ofrece respuesta háptica.
async function playHaptic(effect: () => Promise<void>) {
  if (Platform.OS === 'web') return
  try {
    await effect()
  } catch {
    // La vibración es un complemento de la respuesta visual.
  }
}

// Acompaña la pulsación de una acción.
export const hapticTap = () =>
  playHaptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light))

// Acompaña el cambio de una selección.
export const hapticSelection = () => playHaptic(Haptics.selectionAsync)

// Confirma una operación completada.
export const hapticSuccess = () =>
  playHaptic(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  )

// Señala un error que requiere atención.
export const hapticError = () =>
  playHaptic(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
  )
