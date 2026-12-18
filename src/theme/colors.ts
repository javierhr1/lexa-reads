// Este archivo se genera desde src/theme/tokens.json. No editar manualmente.
import { useThemeStore } from '~/stores/theme.store'

// Valores para StyleSheet.create() o cuando no hay acceso a clases NativeWind.
export const rawDark = {
  bg: '#110E0B',
  surface: '#1B1713',
  sr: '#25201A',
  sh: '#312B24',
  border: '#595149',
  borderSubtle: '#332D26',
  text: '#F4EFE6',
  t2: '#A99F93',
  t3: '#8F857A',
  accent: '#D9884B',
  accentText: '#E59A60',
  onAccent: '#14100C',
  error: '#F06A6A',
  errorBg: '#2D1817',
  success: '#67C58E',
  successBg: '#172B20',
  warning: '#E6B84C',
  controlBorder: '#776D63',
  accentSolid: '#D9884B'
} as const

export const rawLight = {
  bg: '#FAF7F2',
  surface: '#FFFFFF',
  sr: '#F1EAE0',
  sh: '#E4DACD',
  border: '#B5ABA0',
  borderSubtle: '#DDD4C8',
  text: '#181411',
  t2: '#5F564D',
  t3: '#756B61',
  accent: '#B85D2A',
  accentText: '#9A481B',
  onAccent: '#FFFDF9',
  error: '#B92B27',
  errorBg: '#FCECEB',
  success: '#25704B',
  successBg: '#E7F4EC',
  warning: '#9A6700',
  controlBorder: '#8D8277',
  accentSolid: '#AD5525'
} as const

// Colores semánticos que no cambian entre tema claro y oscuro.
export const fixed = {
  accent: '#C4783A',
  accentAlt: {
    blue: '#3A8AB8',
    green: '#5B9A6A',
    rose: '#B8445A'
  },
  star: '#E8C05A',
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
    reading: '#4A96B8',
    read: '#5CAF7E',
    want: '#8A6CD8',
    abandoned: '#787068'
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

export type AppColors = typeof rawDark &
  Omit<typeof fixed, keyof typeof rawDark>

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
