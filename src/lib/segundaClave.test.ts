import { describe, expect, it } from 'vitest'
import { estadoSegundaClave, limpiarCodigo, MARGEN_MS, MINUTOS_ABIERTO } from './segundaClave'

const ahora = Date.parse('2026-01-15T12:00:00Z')
const hace = (minutos: number) => Math.floor(ahora / 1000) - minutos * 60

describe('estadoSegundaClave', () => {
  it('sin autenticador registrado pide registrarlo', () => {
    const estado = estadoSegundaClave({ tieneFactor: false, nivel: 'aal1', metodos: [], ahora })
    expect(estado).toEqual({ paso: 'registrar' })
  })

  it('solo con la contraseña pide el código', () => {
    const metodos = [{ method: 'password', timestamp: hace(1) }]
    const estado = estadoSegundaClave({ tieneFactor: true, nivel: 'aal1', metodos, ahora })
    expect(estado).toEqual({ paso: 'pedir-codigo' })
  })

  it('con un código reciente queda abierto hasta que se cumple el plazo', () => {
    const metodos = [
      { method: 'totp', timestamp: hace(10) },
      { method: 'password', timestamp: hace(200) },
    ]
    const estado = estadoSegundaClave({ tieneFactor: true, nivel: 'aal2', metodos, ahora })
    expect(estado).toEqual({ paso: 'abierto', venceEn: ahora + (MINUTOS_ABIERTO - 10) * 60_000 - MARGEN_MS })
  })

  it('cuando pasa el plazo vuelve a pedir el código', () => {
    const metodos = [{ method: 'totp', timestamp: hace(MINUTOS_ABIERTO) }]
    const estado = estadoSegundaClave({ tieneFactor: true, nivel: 'aal2', metodos, ahora })
    expect(estado).toEqual({ paso: 'pedir-codigo' })
  })

  it('aal2 sin un código del autenticador no abre', () => {
    const estado = estadoSegundaClave({ tieneFactor: true, nivel: 'aal2', metodos: ['totp'], ahora })
    expect(estado).toEqual({ paso: 'pedir-codigo' })
  })
})

describe('limpiarCodigo', () => {
  it('quita espacios y letras y recorta a 6 dígitos', () => {
    expect(limpiarCodigo('123 456')).toBe('123456')
    expect(limpiarCodigo('12a34567')).toBe('123456')
  })
})
