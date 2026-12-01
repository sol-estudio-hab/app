// Avisos de la lectura inicial de información (los llama el cron diario de recordatorios).
//
// Para cada acuerdo activo que exige las lecturas y todavía tiene documentos sin confirmar, y si
// hoy toca (ver tocaAvisarLecturas): notificación en la app, correo, push y WhatsApp. Cada canal
// usa su fila de `notificaciones` como candado contra duplicados, igual que los demás avisos.
// Sin documentos activos en el catálogo no se hace nada.

import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { enviarCorreo } from './correo.ts'
import { fechaColombia, inicioLecturas, plazoLecturas, tocaAvisarLecturas } from './lecturas.ts'
import { escaparHtml } from './plantilla-acuerdo.ts'
import { enviarPushAHuesped } from './push.ts'
import { enviarWhatsappRegistrado } from './whatsapp-registro.ts'

const URL_APP = 'https://pagos.solestudiohab.com/'

interface Documento {
  id: string
  titulo: string
}

interface AcuerdoPendiente {
  id: string
  huesped_id: string
  fecha_ingreso: string
  creado_en: string
  huespedes: {
    correo: string
    nombres: string
    numero_habitacion: string
    numero_whatsapp: string | null
    acepta_whatsapp: boolean
  }
}

function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es', { day: 'numeric', month: 'long' })
}

function correoLecturas({
  nombres,
  pendientes,
  plazo,
  vencido,
}: {
  nombres: string
  pendientes: Documento[]
  plazo: string
  vencido: boolean
}): string {
  const lista = pendientes.map((d) => `<li style="margin:0 0 6px;">${escaparHtml(d.titulo)}</li>`).join('')
  const fechaPlazo = escaparHtml(formatearFecha(plazo))
  const aviso = vencido
    ? `El plazo para completarlo venció el ${fechaPlazo}. Te pedimos hacerlo lo antes posible.`
    : `Tienes hasta el ${fechaPlazo} para completarlo.`
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:24px 0;font-family:Arial,Helvetica,sans-serif;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;max-width:480px;width:100%;">
            <tr>
              <td style="background-color:#0f766e;padding:20px 24px;">
                <span style="color:#ffffff;font-size:18px;font-weight:bold;">Sol Estudio Hab</span>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;color:#1f2937;font-size:15px;line-height:1.6;">
                <p style="margin:0 0 16px;">Hola ${escaparHtml(nombres)},</p>
                <p style="margin:0 0 16px;">Para completar tu proceso de ingreso te falta leer y confirmar la siguiente información:</p>
                <ul style="margin:0 0 16px;padding-left:20px;">${lista}</ul>
                <p style="margin:0 0 16px;">${aviso}</p>
                <p style="margin:0;"><a href="${URL_APP}lecturas" style="display:inline-block;background-color:#0f766e;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Completar lectura</a></p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;background-color:#f8fafc;color:#64748b;font-size:13px;border-top:1px solid #e2e8f0;">
                <strong>— Administración</strong><br><strong>Sol Estudio Hab</strong>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `
}

export interface ResultadoLecturas {
  acuerdosConPendientes: number
  avisados: number
  whatsapp: { enviado: number; fallido: number; omitido: number }
}

export async function avisarLecturasPendientes(supabase: SupabaseClient): Promise<ResultadoLecturas> {
  const resultado: ResultadoLecturas = {
    acuerdosConPendientes: 0,
    avisados: 0,
    whatsapp: { enviado: 0, fallido: 0, omitido: 0 },
  }

  const { data: documentosData } = await supabase
    .from('lecturas_documentos')
    .select('id, titulo')
    .eq('activo', true)
    .order('orden')
    .order('creado_en')
  const documentos = (documentosData ?? []) as Documento[]
  if (documentos.length === 0) return resultado

  const { data: acuerdosData, error } = await supabase
    .from('acuerdos')
    .select(
      'id, huesped_id, fecha_ingreso, creado_en, huespedes!inner(correo, nombres, numero_habitacion, numero_whatsapp, acepta_whatsapp, activo)',
    )
    .eq('estado', 'activo')
    .eq('requiere_lecturas', true)
    .eq('huespedes.activo', true)
  if (error) throw new Error(error.message)
  const acuerdos = (acuerdosData ?? []) as unknown as AcuerdoPendiente[]
  if (acuerdos.length === 0) return resultado

  const { data: leidasData } = await supabase
    .from('acuerdo_lecturas')
    .select('acuerdo_id, documento_id')
    .in(
      'acuerdo_id',
      acuerdos.map((a) => a.id),
    )
  const leidas = new Set(
    ((leidasData ?? []) as { acuerdo_id: string; documento_id: string }[]).map((l) => `${l.acuerdo_id}:${l.documento_id}`),
  )

  const hoy = fechaColombia()

  for (const acuerdo of acuerdos) {
    const pendientes = documentos.filter((d) => !leidas.has(`${acuerdo.id}:${d.id}`))
    if (pendientes.length === 0) continue
    resultado.acuerdosConPendientes++

    const inicio = inicioLecturas(acuerdo.fecha_ingreso, acuerdo.creado_en)
    const plazo = plazoLecturas(acuerdo.fecha_ingreso, acuerdo.creado_en)
    if (!tocaAvisarLecturas(inicio, plazo, hoy)) continue

    const { huespedes: huesped } = acuerdo
    const vencido = hoy > plazo
    const tipo = 'lectura_pendiente'

    await supabase.from('notificaciones').insert({ huesped_id: acuerdo.huesped_id, tipo, canal: 'app', mes_referencia: null })

    const claimCorreo = await supabase
      .from('notificaciones')
      .insert({ huesped_id: acuerdo.huesped_id, tipo, canal: 'correo', mes_referencia: null })
      .select('id')
      .single()
    if (!claimCorreo.error) {
      await enviarCorreo({
        to: [huesped.correo],
        subject: 'Completa la lectura de tu información de ingreso — Sol Estudio Hab',
        html: correoLecturas({ nombres: huesped.nombres, pendientes, plazo, vencido }),
      })
    }

    const claimPush = await supabase
      .from('notificaciones')
      .insert({ huesped_id: acuerdo.huesped_id, tipo, canal: 'push', mes_referencia: null })
      .select('id')
      .single()
    if (!claimPush.error) {
      await enviarPushAHuesped(supabase, acuerdo.huesped_id, {
        title: 'Falta completar tu lectura de ingreso',
        body: `Te faltan ${pendientes.length} documento(s) por leer y confirmar en la app.`,
        url: '/lecturas',
      })
    }

    // El nombre de la plantilla debe coincidir con la aprobada en Meta (ver README).
    const estado = await enviarWhatsappRegistrado(
      supabase,
      { id: acuerdo.huesped_id, ...huesped },
      {
        tipo,
        mesReferencia: null,
        template: 'lectura_pendiente',
        parametros: [huesped.nombres, String(pendientes.length), huesped.numero_habitacion],
      },
    )
    resultado.whatsapp[estado]++
    resultado.avisados++
  }

  return resultado
}
