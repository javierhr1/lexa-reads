import i18n, { changeLanguage } from 'i18next'
import { initReactI18next } from 'react-i18next'
import * as Localization from 'expo-localization'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import es from '~/locales/es.json'
import en from '~/locales/en.json'

export type AppLanguage = 'es' | 'en'

export const SUPPORTED_LANGUAGES: readonly AppLanguage[] = ['es', 'en']
const LANGUAGE_STORAGE_KEY = 'app.language'

let hasUserSelectedLanguage = false

// Normaliza cualquier etiqueta de idioma al código soportado por la app.
export function resolveLanguage(language?: string | null): AppLanguage {
  const code = language?.toLowerCase().split(/[-_]/)[0]
  return code === 'en' ? 'en' : 'es'
}

// Obtiene el idioma inicial del dispositivo con español como respaldo seguro.
function getDeviceLanguage(): AppLanguage {
  try {
    return resolveLanguage(Localization.getLocales()[0]?.languageCode)
  } catch {
    return 'es'
  }
}

// Lee el idioma guardado en navegador de forma síncrona para evitar parpadeos al cargar.
function readWebStoredLanguage(): AppLanguage | null {
  if (Platform.OS !== 'web') return null
  try {
    const value = globalThis.localStorage?.getItem(LANGUAGE_STORAGE_KEY)
    return value === 'es' || value === 'en' ? value : null
  } catch {
    return null
  }
}

// Recupera la preferencia guardada en almacenamiento persistente según la plataforma.
async function loadStoredLanguage(): Promise<AppLanguage | null> {
  try {
    const value =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(LANGUAGE_STORAGE_KEY)
        : typeof SecureStore.getItemAsync === 'function'
          ? await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY)
          : null
    return value === 'es' || value === 'en' ? value : null
  } catch {
    return null
  }
}

// Guarda el idioma elegido en localStorage en web o SecureStore en nativo.
async function persistLanguage(lang: AppLanguage): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(LANGUAGE_STORAGE_KEY, lang)
      return
    }
    if (typeof SecureStore.setItemAsync === 'function') {
      await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, lang)
    }
  } catch {
    // El idioma sigue activo durante la sesión aunque falle el almacenamiento local.
  }
}

// Cambia el idioma activo de inmediato y persiste la elección del lector.
export async function setAppLanguage(lang: AppLanguage): Promise<void> {
  hasUserSelectedLanguage = true
  await changeLanguage(lang)
  await persistLanguage(lang)
}

const initialLanguage = readWebStoredLanguage() ?? getDeviceLanguage()

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en }
  },
  lng: initialLanguage,
  fallbackLng: 'es',
  interpolation: { escapeValue: false }
})

// En nativo hidrata la preferencia persistida sin pisar una selección reciente del usuario.
if (Platform.OS !== 'web') {
  void loadStoredLanguage().then((stored) => {
    if (
      !hasUserSelectedLanguage &&
      stored &&
      resolveLanguage(i18n.language) !== stored
    ) {
      void changeLanguage(stored)
    }
  })
}

export default i18n
