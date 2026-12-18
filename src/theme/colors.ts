// Este archivo se genera desde src/theme/tokens.json. No editar manualmente.
import { useThemeStore } from '~/stores/theme.store'

// Valores para StyleSheet.create() o cuando no hay acceso a clases NativeWind.
export const rawDark = {
  bg: '#110E0B',
  surface: '#1B1713',
  sr: '#25201A',
  sh: '#312B24',
  border: '#595149',
  text: '#F4EFE6',
  t2: '#A99F93',
  t3: '#9C9287',
  accent: '#D9884B',
  onAccent: '#14100C',
  error: '#F06A6A',
  success: '#67C58E',
  warning: '#E6B84C',
  star: '#f9b747',
  status: {
    reading: '#f5b259',
    read: '#77dda5',
    want: '#a6c8ff',
    abandoned: '#b6bfcd'
  },
  borderSubtle: '#332D26',
  accentText: '#E59A60',
  errorBg: '#2D1817',
  successBg: '#172B20',
  controlBorder: '#776D63',
  accentSolid: '#D9884B'
} as const

export const rawLight = {
  bg: '#FAF7F2',
  surface: '#FFFFFF',
  sr: '#F1EAE0',
  sh: '#E4DACD',
  border: '#B5ABA0',
  text: '#181411',
  t2: '#5F564D',
  t3: '#685E54',
  accent: '#A54E22',
  onAccent: '#FFFDF9',
  error: '#B62824',
  success: '#216C47',
  warning: '#875400',
  star: '#a26000',
  status: {
    reading: '#9b4a00',
    read: '#146c37',
    want: '#245fc4',
    abandoned: '#545d6b'
  },
  borderSubtle: '#DDD4C8',
  accentText: '#9A481B',
  errorBg: '#FCECEB',
  successBg: '#E7F4EC',
  controlBorder: '#8D8277',
  accentSolid: '#AD5525'
} as const

// Colores semánticos que no cambian entre tema claro y oscuro.
export const fixed = {
  accent: '#000000',
  accentAlt: {
    blue: '#245fc4',
    green: '#146c37',
    rose: '#a13a57'
  },
  star: '#a26000',
  error: '#ba1a1a',
  warning: '#8a4b00',
  success: '#146c37',
  onAccent: '#ffffff',
  cover: {
    ink: '#F0EAE2',
    backgrounds: [
      '#3D2B1F',
      '#1F3D2B',
      '#1F2B3D',
      '#3D1F2B',
      '#2B3D1F',
      '#2B1F3D'
    ]
  },
  status: {
    reading: '#9b4a00',
    read: '#146c37',
    want: '#245fc4',
    abandoned: '#545d6b'
  },
  avatar: {
    profile: ['#C4783A', '#4A96B8', '#5B9A6A', '#B8445A', '#8A6CD8', '#C49A20'],
    derived: [
      '#C4783A',
      '#4A96B8',
      '#5CAF7E',
      '#8A6CD8',
      '#B8445A',
      '#C49A20',
      '#3A8AB8',
      '#7E5CAF'
    ]
  }
} as const

type ThemePalette = {
  [K in keyof typeof rawDark]: (typeof rawDark)[K] extends string
    ? string
    : { [N in keyof (typeof rawDark)[K]]: string }
}

export type AppColors = Omit<typeof fixed, keyof ThemePalette> & ThemePalette

// Devuelve la paleta del tema activo junto con los colores semánticos fijos.
export function useColors(): AppColors {
  const scheme = useThemeStore((state) => state.scheme)
  const raw = scheme === 'dark' ? rawDark : rawLight
  return { ...fixed, ...raw } as AppColors
}

// Convierte un hexadecimal en rgba para usar transparencias sin duplicar colores.
export function alpha(hex: string, opacity: number): string {
  const numericColor = Number.parseInt(hex.replace('#', ''), 16)
  return (
    'rgba(' +
    (numericColor >> 16) +
    ',' +
    ((numericColor >> 8) & 255) +
    ',' +
    (numericColor & 255) +
    ',' +
    opacity +
    ')'
  )
}
