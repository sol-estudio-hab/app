// Reglas de tiempo de la lectura inicial de información. Sin dependencias, para usarlas igual en las
// Edge Functions y en la web (ver src/lib/lecturas.test.ts). Todas las fechas son 'AAAA-MM-DD'.

/** Días que tiene el huésped, desde el inicio de su acuerdo, para leer todo. */
export const DIAS_PLAZO_LECTURAS = 5
/** Pasado el plazo, cada cuántos días se le sigue avisando mientras falte algo. */
export const DIAS_ENTRE_AVISOS_VENCIDO = 3

const ZONA_HORARIA = 'America/Bogota'

/** Fecha de hoy (o de la marca dada) en Colombia, como 'AAAA-MM-DD'. */
export function fechaColombia(marca: Date | string = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(marca))
}

function aUtc(fecha: string): number {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return Date.UTC(anio, mes - 1, dia)
}

export function sumarDiasFecha(fecha: string, dias: number): string {
  return new Date(aUtc(fecha) + dias * 86_400_000).toISOString().slice(0, 10)
}

export function diasEntreFechas(desde: string, hasta: string): number {
  return Math.round((aUtc(hasta) - aUtc(desde)) / 86_400_000)
}

/** Día en que empieza el conteo: el más tardío entre la fecha de ingreso y el día en que se creó el acuerdo. */
export function inicioLecturas(fechaIngreso: string, creadoEn: string): string {
  const creado = fechaColombia(creadoEn)
  return fechaIngreso > creado ? fechaIngreso : creado
}

/** Último día del plazo para completar las lecturas. */
export function plazoLecturas(fechaIngreso: string, creadoEn: string): string {
  return sumarDiasFecha(inicioLecturas(fechaIngreso, creadoEn), DIAS_PLAZO_LECTURAS)
}

/**
 * ¿Toca avisar hoy? Todos los días hasta el fin del plazo; después, cada DIAS_ENTRE_AVISOS_VENCIDO
 * días contados desde el vencimiento (para no insistir a diario sin fin).
 */
export function tocaAvisarLecturas(inicio: string, plazo: string, hoy: string): boolean {
  if (hoy < inicio) return false
  if (hoy <= plazo) return true
  return diasEntreFechas(plazo, hoy) % DIAS_ENTRE_AVISOS_VENCIDO === 0
}

export type EstadoLecturas = 'completo' | 'en_plazo' | 'vencido'

export function estadoLecturas({ faltan, plazo, hoy }: { faltan: number; plazo: string; hoy: string }): EstadoLecturas {
  if (faltan === 0) return 'completo'
  return hoy > plazo ? 'vencido' : 'en_plazo'
}
