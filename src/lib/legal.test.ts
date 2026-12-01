import { describe, expect, it } from 'vitest'
import { validarConsentimientos } from './consentimientos'
import { DOCUMENTOS_LEGALES, VERSION_LEGAL, esRutaLegal } from './legal'

describe('validarConsentimientos', () => {
  it('exige las dos autorizaciones', () => {
    expect(validarConsentimientos({ notificaciones: false, politicas: false })).toMatch(/notificaciones/)
    expect(validarConsentimientos({ notificaciones: true, politicas: false })).toMatch(/políticas/)
    expect(validarConsentimientos({ notificaciones: false, politicas: true })).toMatch(/notificaciones/)
  })

  it('no devuelve error cuando están las dos', () => {
    expect(validarConsentimientos({ notificaciones: true, politicas: true })).toBeNull()
  })
})

describe('esRutaLegal', () => {
  it('reconoce las cuatro páginas legales y nada más', () => {
    for (const documento of DOCUMENTOS_LEGALES) expect(esRutaLegal(documento.to)).toBe(true)
    expect(esRutaLegal('/pagos')).toBe(false)
    expect(esRutaLegal('/')).toBe(false)
    expect(esRutaLegal('/registro')).toBe(false)
  })
})

describe('VERSION_LEGAL', () => {
  it('tiene formato de fecha AAAA-MM-DD', () => {
    expect(VERSION_LEGAL).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
