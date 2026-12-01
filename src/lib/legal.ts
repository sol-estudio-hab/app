// Datos y constantes de las páginas legales (políticas, reglas, protección de datos, cookies).

/**
 * Versión de los documentos legales que acepta el huésped (se guarda en `huespedes.version_politicas`).
 * Cámbiala SOLO cuando un documento cambie de fondo: a todos los huéspedes se les vuelve a pedir
 * la aceptación al ingresar. Un arreglo de ortografía no la necesita.
 */
export const VERSION_LEGAL = '2026-12-01'
export const FECHA_LEGAL = '1 de diciembre de 2026'

/** Quién trata los datos. Si el negocio tiene razón social, NIT o dirección, agrégalos aquí y se muestran solos. */
export const RESPONSABLE: {
  marca: string
  nombre: string
  correo: string
  telefono: string
  sitio: string
  ciudad: string
  razonSocial?: string
  nit?: string
  direccion?: string
} = {
  marca: 'Sol Estudio HAB',
  nombre: 'Habitaciones Universitarias Aguas Claras (Sol Estudio HAB)',
  correo: 'aguasclaras713@gmail.com',
  telefono: '305-363-8927',
  sitio: 'https://pagos.solestudiohab.com',
  ciudad: 'Villavicencio (Meta), Colombia',
}

export const DOCUMENTOS_LEGALES = [
  { to: '/politicas', etiqueta: 'Políticas de uso' },
  { to: '/reglas', etiqueta: 'Reglas de convivencia' },
  { to: '/proteccion-de-datos', etiqueta: 'Protección de datos' },
  { to: '/cookies', etiqueta: 'Cookies y almacenamiento' },
] as const

/** Clave donde el navegador recuerda que ya se leyó el aviso de almacenamiento. */
export const CLAVE_AVISO_ALMACENAMIENTO = 'sol-aviso-almacenamiento'

/** En estas pantallas no se pide la aceptación obligatoria: el huésped necesita poder leerlas. */
export function esRutaLegal(pathname: string): boolean {
  return DOCUMENTOS_LEGALES.some((documento) => pathname === documento.to)
}
