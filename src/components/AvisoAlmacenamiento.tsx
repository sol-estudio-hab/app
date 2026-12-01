import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CLAVE_AVISO_ALMACENAMIENTO } from '../lib/legal'

function yaLeido(): boolean {
  try {
    return localStorage.getItem(CLAVE_AVISO_ALMACENAMIENTO) === 'si'
  } catch {
    return false
  }
}

/**
 * Aviso informativo sobre el almacenamiento del navegador. La app solo usa almacenamiento necesario
 * (sesión y caché); lo opcional (push) tiene su propio permiso. Por eso no hay "rechazar".
 */
export default function AvisoAlmacenamiento() {
  const [visible, setVisible] = useState(() => !yaLeido())

  if (!visible) return null

  function entendido() {
    try {
      localStorage.setItem(CLAVE_AVISO_ALMACENAMIENTO, 'si')
    } catch {
      // Sin almacenamiento disponible: el aviso volverá a salir, no pasa nada.
    }
    setVisible(false)
  }

  return (
    <div
      role="region"
      aria-label="Aviso de almacenamiento"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
    >
      <p className="text-sm text-slate-700">
        Esta app usa solo el almacenamiento del navegador necesario para mantener tu sesión y funcionar. No usamos cookies
        de publicidad ni de seguimiento.{' '}
        <Link to="/cookies" className="text-marca-700 underline">
          Más información
        </Link>
      </p>
      <button
        type="button"
        onClick={entendido}
        className="mt-3 w-full rounded-lg bg-marca-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marca-800"
      >
        Entendido
      </button>
    </div>
  )
}
