import { describe, expect, it } from 'vitest'
import { esCorreoValido, separarDestinatarios } from '../../supabase/functions/_shared/destinatarios'

describe('esCorreoValido', () => {
  it('acepta correos normales', () => {
    expect(esCorreoValido('ana.perez+arriendo@gmail.com')).toBe(true)
    expect(esCorreoValido('  Ana_P@correo.edu.co ')).toBe(true)
  })

  it('rechaza correos mal escritos', () => {
    for (const correo of ['ana:perez@gmail.com', 'ana perez@gmail.com', 'ana@gmail', 'ana@@gmail.com', 'ana..p@gmail.com', 'ana.@gmail.com', 'ana@gmail.com,', '']) {
      expect(esCorreoValido(correo), correo).toBe(false)
    }
  })
})

describe('separarDestinatarios', () => {
  it('aparta los inválidos sin perder los demás y quita repetidos y vacíos', () => {
    expect(
      separarDestinatarios(['Ana@gmail.com', 'ana@gmail.com ', 'luz:m@gmail.com', null, undefined, '  ', 'admin@correo.com']),
    ).toEqual({ validos: ['ana@gmail.com', 'admin@correo.com'], descartados: ['luz:m@gmail.com'] })
  })
})
