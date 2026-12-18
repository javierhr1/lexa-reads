export const fonts = {
  serif: 'PlayfairDisplay',
  sans: 'DMSans'
} as const

// Use for StyleSheet / inline styles
export const fontFamily = {
  serif: 'PlayfairDisplay_400Regular',
  serifItalic: 'PlayfairDisplay_400Regular_Italic',
  serifSemiBold: 'PlayfairDisplay_600SemiBold',
  serifBold: 'PlayfairDisplay_700Bold',
  sans: 'DMSans_400Regular',
  sansLight: 'DMSans_300Light',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold'
} as const

export const fontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 22,
  '2xl': 28,
  '3xl': 34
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
    fontFamily: fontFamily.sansSemiBold
  },
  sub: { fontSize: 14.5, lineHeight: 21 },
  cta: { fontSize: 15.5, lineHeight: 20, fontFamily: fontFamily.sansSemiBold },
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
