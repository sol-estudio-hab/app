// Autorizaciones obligatorias para crear la cuenta o seguir usando la app.

export interface Consentimientos {
  /** Notificaciones por correo y por WhatsApp. */
  notificaciones: boolean
  /** Políticas de uso, reglas de convivencia y tratamiento de datos personales. */
  politicas: boolean
}

/** Devuelve el mensaje de error, o null si están todas las autorizaciones. */
export function validarConsentimientos({ notificaciones, politicas }: Consentimientos): string | null {
  if (!notificaciones) {
    return 'Debes autorizar las notificaciones por correo y por WhatsApp para continuar.'
  }
  if (!politicas) {
    return 'Debes aceptar las políticas de uso, las reglas de convivencia y el tratamiento de tus datos personales para continuar.'
  }
  return null
}
