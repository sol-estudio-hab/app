export type EstadoAcuerdo = 'activo' | 'finalizado'
export type EstadoPago = 'pendiente' | 'cargado' | 'verificado' | 'rechazado'

export interface Huesped {
  id: string
  correo: string
  nombres: string
  numero_habitacion: string
  numero_whatsapp: string | null
  acepta_whatsapp: boolean
  acepta_whatsapp_en: string | null
  /** Versión de las políticas que aceptó (null = aún no). Ausente hasta aplicar la migración 0021. */
  version_politicas?: string | null
  acepta_politicas_en?: string | null
  origen_alta?: 'registro' | 'admin' | null
  activo: boolean
  archivado: boolean
  archivado_en: string | null
  creado_en: string
  actualizado_en: string
}

export interface Acuerdo {
  id: string
  huesped_id: string
  fecha_ingreso: string // formato YYYY-MM-DD
  meses_acuerdo: number
  estado: EstadoAcuerdo
  creado_en: string
  deposito_pago_unico: boolean
  deposito_valor: number | null
  /** Si debe leer y confirmar la información de ingreso. Ausente hasta aplicar la migración 0022. */
  requiere_lecturas?: boolean
}

export interface Pago {
  id: string
  acuerdo_id: string
  mes_pagado: string // formato YYYY-MM
  archivo_url: string | null
  estado: EstadoPago
  fecha_carga: string | null
  verificado_por: string | null
  fecha_verificacion: string | null
  observaciones: string | null
}

export interface Deposito {
  id: string
  acuerdo_id: string
  numero_cargue: 1 | 2
  archivo_url: string | null
  estado: EstadoPago
  fecha_carga: string | null
  verificado_por: string | null
  fecha_verificacion: string | null
  observaciones: string | null
}

export interface Contrato {
  id: string
  huesped_id: string
  archivo_url: string
  nombre_archivo: string
  subido_por: string
  creado_en: string
  confirmado_leido: boolean
  confirmado_en: string | null
  /** Bucket donde vive el PDF: 'contratos' (subido a mano) o 'firmas' (firmado digitalmente). */
  bucket: string
  /** Si viene de una firma digital, el contrato de firma al que está vinculado (mismo archivo). */
  firma_contrato_id: string | null
}

export type TipoNotificacion =
  | 'recordatorio'
  | 'mora'
  | 'confirmacion'
  | 'fin_acuerdo'
  | 'aviso_basura'
  | 'lectura_pendiente'
export type CanalNotificacion = 'correo' | 'push' | 'app'

export interface Notificacion {
  id: string
  huesped_id: string
  tipo: TipoNotificacion
  canal: CanalNotificacion
  mes_referencia: string | null
  enviado_en: string
  leido: boolean
}
