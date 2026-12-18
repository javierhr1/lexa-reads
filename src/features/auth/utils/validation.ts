import { z } from 'zod'

// Evalúa los mismos requisitos en la validación y en las indicaciones visibles.
export const hasPasswordNumber = (password: string) => /\d/.test(password)
export const passwordMinLength = 8

export const authEmail = z
  .string()
  .trim()
  .pipe(z.email({ error: 'Escribe un correo válido.' }))

export const authPassword = z
  .string()
  .min(passwordMinLength, 'Usa al menos 8 caracteres.')
  .refine(hasPasswordNumber, 'Incluye un número.')
