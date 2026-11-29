import { describe, expect, it } from 'vitest'
import { nombreMes, normalizarNumeroWhatsapp } from '../../supabase/functions/_shared/whatsapp-formato'

describe('nombreMes', () => {
  it('convierte AAAA-MM en nombre de mes y año', () => {
    expect(nombreMes('2026-10')).toBe('Octubre 2026')
    expect(nombreMes('2027-01')).toBe('Enero 2027')
    expect(nombreMes('2026-12')).toBe('Diciembre 2026')
  })

  it('deja igual un texto que no es un mes válido', () => {
    expect(nombreMes('2026-13')).toBe('2026-13')
    expect(nombreMes('hola')).toBe('hola')
  })
})

describe('normalizarNumeroWhatsapp', () => {
  it('agrega el indicativo 57 a un celular colombiano de 10 dígitos', () => {
    expect(normalizarNumeroWhatsapp('300 123 4567')).toBe('573001234567')
  })

  it('respeta un número que ya trae indicativo, quitando símbolos', () => {
    expect(normalizarNumeroWhatsapp('+57 300-123-4567')).toBe('573001234567')
  })
})
