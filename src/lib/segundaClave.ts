// Segunda clave del administrador (código de Google Authenticator).
// Aquí solo se decide qué pantalla mostrar; quien de verdad bloquea los datos es la
// base (migración 0025), con el mismo plazo.

export const MINUTOS_ABIERTO = 60
/** La pantalla se bloquea un poco antes que la base, para no quedar abierta y sin datos. */
export const MARGEN_MS = 60_000

export interface MetodoSesion {
  method: string
  /** Segundos desde 1970, como viene en la sesión. */
  timestamp: number
}

export type EstadoSegundaClave =
  | { paso: 'registrar' }
  | { paso: 'pedir-codigo' }
  | { paso: 'abierto'; venceEn: number }

export function estadoSegundaClave({
  tieneFactor,
  nivel,
  metodos,
  ahora,
}: {
  /** Hay un autenticador ya verificado en la cuenta. */
  tieneFactor: boolean
  /** 'aal1' = solo contraseña; 'aal2' = con código. */
  nivel: string | null
  metodos: readonly (MetodoSesion | string)[]
  ahora: number
}): EstadoSegundaClave {
  if (!tieneFactor) return { paso: 'registrar' }
  if (nivel !== 'aal2') return { paso: 'pedir-codigo' }

  const codigos = metodos.flatMap((m) => (typeof m !== 'string' && m.method === 'totp' ? [m.timestamp] : []))
  if (codigos.length === 0) return { paso: 'pedir-codigo' }

  const venceEn = Math.max(...codigos) * 1000 + MINUTOS_ABIERTO * 60_000 - MARGEN_MS
  return venceEn > ahora ? { paso: 'abierto', venceEn } : { paso: 'pedir-codigo' }
}

export function traducirErrorCodigo(mensaje: string): string {
  if (/invalid totp code/i.test(mensaje)) {
    return 'Código incorrecto. Escribe el que muestra ahora Google Authenticator.'
  }
  if (/rate limit|too many/i.test(mensaje)) return 'Demasiados intentos. Espera unos minutos.'
  return mensaje
}

/** Deja solo los 6 dígitos (Google Authenticator los muestra como "123 456"). */
export function limpiarCodigo(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 6)
}
