// Formatos usados en los mensajes de WhatsApp. Sin dependencias para poder probarlos
// con vitest (ver src/lib/whatsappFormato.test.ts).

/**
 * Normaliza un número de WhatsApp al formato que espera la Cloud API
 * (indicativo de país + número, sin espacios/guiones/"+"). Si el huésped
 * no incluyó el indicativo (los celulares colombianos tienen 10 dígitos
 * sin él), se le agrega el de Colombia (57) para que el envío no falle.
 */
export function normalizarNumeroWhatsapp(numero: string): string {
  const soloDigitos = numero.replace(/\D/g, '')
  return soloDigitos.length === 10 ? `57${soloDigitos}` : soloDigitos
}

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

/** "2026-10" → "Octubre 2026". Si no reconoce el formato, devuelve el texto original. */
export function nombreMes(mesYYYYMM: string): string {
  const partes = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mesYYYYMM)
  if (!partes) return mesYYYYMM
  return `${MESES[Number(partes[2]) - 1]} ${partes[1]}`
}
