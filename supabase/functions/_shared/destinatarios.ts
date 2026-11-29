// Validación de correos antes de enviar. Resend rechaza el envío COMPLETO si un solo
// destinatario está mal escrito. Sin dependencias: lo usan las funciones y la web.

const CORREO_VALIDO = /^[a-z0-9_%+'-]+(\.[a-z0-9_%+'-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/

export function esCorreoValido(correo: string): boolean {
  return CORREO_VALIDO.test(correo.trim().toLowerCase())
}

/** Limpia y quita repetidos; separa los correos que se pueden usar de los mal escritos. */
export function separarDestinatarios(correos: (string | null | undefined)[]): {
  validos: string[]
  descartados: string[]
} {
  const limpios = new Set(correos.map((c) => c?.trim().toLowerCase() ?? '').filter(Boolean))
  const validos: string[] = []
  const descartados: string[] = []
  for (const correo of limpios) (esCorreoValido(correo) ? validos : descartados).push(correo)
  return { validos, descartados }
}
