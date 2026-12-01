import type { SupabaseClient } from '@supabase/supabase-js'
import {
  type EstadoLecturas,
  estadoLecturas,
  fechaColombia,
  plazoLecturas,
} from '../../supabase/functions/_shared/lecturas'
import type { Acuerdo } from '../types/dominio'

/** Evento para que la franja superior se actualice cuando el huésped confirma una lectura. */
export const EVENTO_LECTURAS = 'lecturas-actualizadas'

export interface DocumentoLectura {
  id: string
  titulo: string
  descripcion: string | null
  url: string
  orden: number
  activo: boolean
}

export interface DocumentoConLectura extends DocumentoLectura {
  leidoEn: string | null
}

export interface EstadoLecturasAcuerdo {
  /** Falso si el acuerdo no exige la lectura (los anteriores a la función o sin documentos activos). */
  requiere: boolean
  documentos: DocumentoConLectura[]
  total: number
  faltan: number
  /** Último día del plazo ('AAAA-MM-DD'). */
  plazo: string
  estado: EstadoLecturas
}

const SIN_LECTURAS: EstadoLecturasAcuerdo = {
  requiere: false,
  documentos: [],
  total: 0,
  faltan: 0,
  plazo: '',
  estado: 'completo',
}

/** Documentos activos y cuáles ya confirmó el huésped en su acuerdo. */
export async function cargarEstadoLecturas(
  supabase: SupabaseClient,
  acuerdo: Pick<Acuerdo, 'id' | 'fecha_ingreso' | 'creado_en' | 'requiere_lecturas'>,
): Promise<EstadoLecturasAcuerdo> {
  if (!acuerdo.requiere_lecturas) return SIN_LECTURAS

  const [documentosRes, lecturasRes] = await Promise.all([
    supabase.from('lecturas_documentos').select('*').eq('activo', true).order('orden').order('creado_en'),
    supabase.from('acuerdo_lecturas').select('documento_id, leido_en').eq('acuerdo_id', acuerdo.id),
  ])
  if (documentosRes.error || lecturasRes.error) {
    throw new Error(documentosRes.error?.message ?? lecturasRes.error?.message)
  }

  const leidas = new Map(
    ((lecturasRes.data ?? []) as { documento_id: string; leido_en: string }[]).map((l) => [l.documento_id, l.leido_en]),
  )
  const documentos = ((documentosRes.data ?? []) as DocumentoLectura[]).map((d) => ({
    ...d,
    leidoEn: leidas.get(d.id) ?? null,
  }))
  if (documentos.length === 0) return SIN_LECTURAS

  const faltan = documentos.filter((d) => !d.leidoEn).length
  const plazo = plazoLecturas(acuerdo.fecha_ingreso, acuerdo.creado_en)
  return {
    requiere: true,
    documentos,
    total: documentos.length,
    faltan,
    plazo,
    estado: estadoLecturas({ faltan, plazo, hoy: fechaColombia() }),
  }
}

/** '2026-12-08' → '8 de diciembre'. */
export function fechaLarga(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es', { day: 'numeric', month: 'long' })
}

/** Un enlace de la app (empieza por "/") se abre con el router; los demás son externos. */
export function esEnlaceInterno(url: string): boolean {
  return url.startsWith('/')
}

export function urlValida(url: string): boolean {
  return /^(https?:\/\/\S+|\/\S*)$/.test(url.trim())
}
