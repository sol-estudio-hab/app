// Helper compartido para enviar mensajes de WhatsApp vía la Cloud API de
// Meta (WhatsApp Business Platform). A diferencia del correo, WhatsApp
// exige que el mensaje sea una PLANTILLA previamente aprobada por Meta —
// no se puede mandar texto libre a un huésped que no te haya escrito
// primero. El nombre en `template` debe coincidir exactamente con el
// nombre de la plantilla aprobada en Meta Business Manager.
//
// Requiere los secrets: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID.
// Sin ellos no se intenta enviar nada (ver whatsappConfigurado).

import { normalizarNumeroWhatsapp } from './whatsapp-formato.ts'

/**
 * Versión de la Graph API de Meta. Cada versión vence ~2 años después de publicarse:
 * revisar https://developers.facebook.com/docs/graph-api/changelog/versions
 */
const VERSION_API = 'v26.0'

const WHATSAPP_TOKEN = Deno.env.get('WHATSAPP_TOKEN')
const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')

export function whatsappConfigurado(): boolean {
  return Boolean(WHATSAPP_TOKEN && WHATSAPP_PHONE_NUMBER_ID)
}

interface EnvioWhatsapp {
  /** Número tal como lo guardó el huésped (con o sin indicativo de país). */
  to: string
  /** Nombre exacto de la plantilla aprobada en Meta Business Manager. */
  template: string
  languageCode?: string
  /** Valores para las variables {{1}}, {{2}}, ... del cuerpo de la plantilla. */
  parametros?: string[]
}

export type ResultadoWhatsapp = { ok: true } | { ok: false; error: string }

const MAX_ERROR = 500

export async function enviarWhatsapp(envio: EnvioWhatsapp, intentos = 2): Promise<ResultadoWhatsapp> {
  if (!whatsappConfigurado()) return { ok: false, error: 'WhatsApp no está configurado.' }

  const body = {
    messaging_product: 'whatsapp',
    to: normalizarNumeroWhatsapp(envio.to),
    type: 'template',
    template: {
      name: envio.template,
      language: { code: envio.languageCode ?? 'es' },
      ...(envio.parametros?.length
        ? {
            components: [
              {
                type: 'body',
                parameters: envio.parametros.map((texto) => ({ type: 'text', text: texto })),
              },
            ],
          }
        : {}),
    },
  }

  let ultimoError = 'Error desconocido'
  for (let intento = 1; intento <= intentos; intento++) {
    try {
      const respuesta = await fetch(
        `https://graph.facebook.com/${VERSION_API}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        },
      )
      if (respuesta.ok) return { ok: true }
      ultimoError = `HTTP ${respuesta.status}: ${(await respuesta.text()).slice(0, MAX_ERROR)}`
      console.error(`Intento ${intento} de envío de WhatsApp falló:`, ultimoError)
      // Un error del pedido (número o plantilla inválidos) no se arregla reintentando.
      if (respuesta.status < 500 && respuesta.status !== 429) break
    } catch (excepcion) {
      // Sin respuesta no se sabe si Meta lo recibió: no se reintenta para no duplicar.
      ultimoError = `Sin respuesta de Meta: ${String(excepcion).slice(0, MAX_ERROR)}`
      console.error(ultimoError)
      break
    }
  }
  return { ok: false, error: ultimoError }
}
