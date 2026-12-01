// Envío de un aviso por WhatsApp dejando registro del resultado.
//
// La fila en `notificaciones` se crea ANTES de enviar: su índice único (huésped, tipo,
// canal, mes, día) es el candado que impide mandar el mismo aviso dos veces si el cron
// se ejecuta de nuevo. Después se marca como 'enviado' o 'fallido' con el motivo.
// No hay cola de reintentos: lo que falla no se acumula ni se envía más tarde.

import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { enviarWhatsapp, whatsappConfigurado } from './whatsapp.ts'

interface Destinatario {
  id: string
  numero_whatsapp: string | null
  acepta_whatsapp: boolean
}

interface Aviso {
  tipo: 'aviso_basura' | 'mora' | 'mora_whatsapp' | 'lectura_pendiente'
  mesReferencia: string | null
  template: string
  parametros?: string[]
}

export type EstadoEnvio = 'enviado' | 'fallido' | 'omitido'

export async function enviarWhatsappRegistrado(
  supabase: SupabaseClient,
  huesped: Destinatario,
  aviso: Aviso,
): Promise<EstadoEnvio> {
  // Sin credenciales, sin número o sin autorización: no se intenta ni se registra.
  if (!whatsappConfigurado() || !huesped.numero_whatsapp || !huesped.acepta_whatsapp) return 'omitido'

  const { data: reserva, error } = await supabase
    .from('notificaciones')
    .insert({ huesped_id: huesped.id, tipo: aviso.tipo, canal: 'whatsapp', mes_referencia: aviso.mesReferencia })
    .select('id')
    .single()
  if (error || !reserva) return 'omitido' // ya se envió (o intentó) hoy

  const resultado = await enviarWhatsapp({
    to: huesped.numero_whatsapp,
    template: aviso.template,
    parametros: aviso.parametros,
  })
  await supabase
    .from('notificaciones')
    .update({
      resultado: resultado.ok ? 'enviado' : 'fallido',
      detalle_error: resultado.ok ? null : resultado.error,
    })
    .eq('id', reserva.id)

  return resultado.ok ? 'enviado' : 'fallido'
}
