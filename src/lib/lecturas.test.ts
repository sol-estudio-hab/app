import { describe, expect, it } from 'vitest'
import {
  DIAS_PLAZO_LECTURAS,
  diasEntreFechas,
  estadoLecturas,
  fechaColombia,
  inicioLecturas,
  plazoLecturas,
  sumarDiasFecha,
  tocaAvisarLecturas,
} from '../../supabase/functions/_shared/lecturas'

describe('fechas', () => {
  it('suma días cruzando meses y años', () => {
    expect(sumarDiasFecha('2026-12-29', 5)).toBe('2027-01-03')
    expect(sumarDiasFecha('2026-02-26', 5)).toBe('2026-03-03')
  })

  it('cuenta los días entre dos fechas', () => {
    expect(diasEntreFechas('2026-12-03', '2026-12-08')).toBe(5)
    expect(diasEntreFechas('2026-12-08', '2026-12-03')).toBe(-5)
  })

  it('usa la fecha de Colombia: las 11 p. m. del 2 de diciembre allá ya son el 3 en UTC', () => {
    expect(fechaColombia('2026-12-03T04:30:00Z')).toBe('2026-12-02')
    expect(fechaColombia('2026-12-03T05:00:00Z')).toBe('2026-12-03')
  })
})

describe('plazo de lecturas', () => {
  it('el plazo es de 5 días desde el inicio del acuerdo', () => {
    expect(DIAS_PLAZO_LECTURAS).toBe(5)
    // Ingreso y registro el mismo día.
    expect(plazoLecturas('2026-12-03', '2026-12-03T15:00:00Z')).toBe('2026-12-08')
  })

  it('si el acuerdo se registra después del ingreso, cuenta desde el registro', () => {
    expect(inicioLecturas('2026-11-20', '2026-12-03T15:00:00Z')).toBe('2026-12-03')
    expect(plazoLecturas('2026-11-20', '2026-12-03T15:00:00Z')).toBe('2026-12-08')
  })

  it('si se registra antes del ingreso, cuenta desde el ingreso', () => {
    expect(inicioLecturas('2027-01-15', '2026-12-03T15:00:00Z')).toBe('2027-01-15')
  })
})

describe('tocaAvisarLecturas', () => {
  const inicio = '2026-12-03'
  const plazo = '2026-12-08'

  it('no avisa antes del inicio', () => {
    expect(tocaAvisarLecturas(inicio, plazo, '2026-12-02')).toBe(false)
  })

  it('avisa todos los días del plazo, incluidos el primero y el último', () => {
    for (const dia of ['2026-12-03', '2026-12-04', '2026-12-06', '2026-12-08']) {
      expect(tocaAvisarLecturas(inicio, plazo, dia)).toBe(true)
    }
  })

  it('vencido, avisa cada 3 días desde el vencimiento', () => {
    expect(tocaAvisarLecturas(inicio, plazo, '2026-12-09')).toBe(false)
    expect(tocaAvisarLecturas(inicio, plazo, '2026-12-10')).toBe(false)
    expect(tocaAvisarLecturas(inicio, plazo, '2026-12-11')).toBe(true)
    expect(tocaAvisarLecturas(inicio, plazo, '2026-12-14')).toBe(true)
    expect(tocaAvisarLecturas(inicio, plazo, '2026-12-15')).toBe(false)
  })
})

describe('estadoLecturas', () => {
  it('completo, en plazo o vencido', () => {
    expect(estadoLecturas({ faltan: 0, plazo: '2026-12-08', hoy: '2026-12-20' })).toBe('completo')
    expect(estadoLecturas({ faltan: 2, plazo: '2026-12-08', hoy: '2026-12-08' })).toBe('en_plazo')
    expect(estadoLecturas({ faltan: 2, plazo: '2026-12-08', hoy: '2026-12-09' })).toBe('vencido')
  })
})
