export const fonts = {
  serif: 'Newsreader',
  sans: 'DM Sans'
} as const

// Use for StyleSheet / inline styles
export const fontFamily = {
  serif: 'Newsreader_400Regular',
  serifItalic: 'Newsreader_400Regular_Italic',
  serifSemiBold: 'Newsreader_600SemiBold',
  serifBold: 'Newsreader_700Bold',
  sans: 'DMSans_400Regular',
  sansLight: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold',
  sansBold: 'DMSans_700Bold'
} as const

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  md: 18,
  lg: 22,
  xl: 28,
  '2xl': 32,
  '3xl': 36
} as const

export const lineHeight = {
  tight: 1.2,
  normal: 1.45,
  relaxed: 1.65
} as const

export const letterSpacing = {
  tight: -0.02,
  normal: 0,
  wide: 0.05,
  wider: 0.1,
  widest: 0.16
} as const

// Escala semántica de Auth para estilos nativos que no usan clases.
export const authTypography = {
  caption: { fontSize: 12, lineHeight: 17 },
  label: {
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: -0.065,
    fontFamily: 'DMSans_600SemiBold'
  },
  sub: { fontSize: 14.5, lineHeight: 21 },
  cta: { fontSize: 15.5, lineHeight: 20, fontFamily: 'DMSans_600SemiBold' },
  input: { fontSize: 16, lineHeight: 22 },
  title: {
    fontSize: 31,
    lineHeight: 35,
    letterSpacing: -0.775,
    fontFamily: 'Newsreader_500Medium'
  },
  hero: {
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.9,
    fontFamily: 'Newsreader_500Medium'
  }
} as const
