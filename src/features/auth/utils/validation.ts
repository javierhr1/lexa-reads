import { z } from 'zod'

// Evalúa los mismos requisitos en la validación y en las indicaciones visibles.
export const hasPasswordNumber = (password: string) => /\d/.test(password)
export const passwordMinLength = 8

export const authEmail = z
  .string()
  .trim()
  .pipe(z.email({ error: 'auth.directionA.emailInvalid' }))

export const authPassword = z
  .string()
  .min(passwordMinLength, 'auth.directionA.passwordTooShort')
  .refine(hasPasswordNumber, 'auth.directionA.passwordNeedsNumber')
