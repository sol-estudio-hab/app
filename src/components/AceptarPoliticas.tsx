import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { validarConsentimientos } from '../lib/consentimientos'
import { VERSION_LEGAL } from '../lib/legal'
import { getSupabase } from '../lib/supabase'
import TextosAceptacion from './TextosAceptacion'

/**
 * Se muestra al huésped que todavía no aceptó la versión vigente de las políticas (cuentas creadas por la
 * administración o anteriores a estos documentos). No se puede cerrar: hay que aceptar o cerrar sesión.
 */
export default function AceptarPoliticas() {
  const { huesped, recargarPerfil, cerrarSesion } = useAuth()
  const [notificaciones, setNotificaciones] = useState(false)
  const [politicas, setPoliticas] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!huesped) return null

  async function aceptar() {
    const mensaje = validarConsentimientos({ notificaciones, politicas })
    if (mensaje) {
      setError(mensaje)
      return
    }
    setError(null)
    setGuardando(true)
    // La fecha de la aceptación la pone la base de datos al cambiar la versión.
    const { error: errorGuardar } = await getSupabase()
      .from('huespedes')
      .update({ acepta_whatsapp: true, version_politicas: VERSION_LEGAL })
      .eq('id', huesped!.id)
    if (errorGuardar) {
      setGuardando(false)
      setError('No se pudo guardar tu aceptación. Intenta de nuevo.')
      return
    }
    await recargarPerfil()
    setGuardando(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-aceptar" className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 id="titulo-aceptar" className="text-lg font-bold text-marca-900">
          Antes de continuar
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Para seguir usando la plataforma necesitamos tu autorización. Puedes leer cada documento en una pestaña nueva.
        </p>

        <div className="mt-4">
          <TextosAceptacion
            notificaciones={notificaciones}
            politicas={politicas}
            onNotificaciones={setNotificaciones}
            onPoliticas={setPoliticas}
            disabled={guardando}
          />
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
          <button
            type="button"
            onClick={aceptar}
            disabled={guardando}
            className="flex-1 rounded-lg bg-marca-700 px-4 py-2.5 font-semibold text-white hover:bg-marca-800 disabled:opacity-60"
          >
            {guardando ? 'Guardando…' : 'Aceptar y continuar'}
          </button>
          <button
            type="button"
            onClick={() => cerrarSesion()}
            disabled={guardando}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  )
}
