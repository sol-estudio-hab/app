import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  EVENTO_LECTURAS,
  type DocumentoConLectura,
  type EstadoLecturasAcuerdo,
  cargarEstadoLecturas,
  esEnlaceInterno,
  fechaLarga,
} from '../lib/lecturas'
import { getSupabase } from '../lib/supabase'

export default function Lecturas() {
  const { acuerdoActivo } = useAuth()
  const [estado, setEstado] = useState<EstadoLecturasAcuerdo | null>(null)
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set())
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!acuerdoActivo) return
    try {
      setEstado(await cargarEstadoLecturas(getSupabase(), acuerdoActivo))
    } catch {
      setError('No se pudo cargar la información. Intenta de nuevo.')
    }
  }, [acuerdoActivo])

  useEffect(() => {
    cargar()
  }, [cargar])

  function marcarAbierto(id: string) {
    setAbiertos((actuales) => new Set(actuales).add(id))
  }

  async function confirmarLectura(documento: DocumentoConLectura) {
    if (!acuerdoActivo) return
    setError(null)
    setConfirmando(documento.id)
    const { error: errorGuardar } = await getSupabase()
      .from('acuerdo_lecturas')
      .insert({ acuerdo_id: acuerdoActivo.id, documento_id: documento.id })
    setConfirmando(null)
    // 23505 = ya estaba confirmado (por ejemplo, desde otra pestaña): no es un error para el huésped.
    if (errorGuardar && errorGuardar.code !== '23505') {
      setError('No se pudo guardar la confirmación. Intenta de nuevo.')
      return
    }
    await cargar()
    window.dispatchEvent(new Event(EVENTO_LECTURAS))
  }

  if (!acuerdoActivo) {
    return (
      <section className="mx-auto max-w-2xl">
        <h1 className="text-xl font-bold text-marca-900">Lecturas de ingreso</h1>
        <p className="mt-3 text-slate-600">No tienes un acuerdo activo.</p>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-xl font-bold text-marca-900">Lecturas de ingreso</h1>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {!estado && !error && <p className="mt-6 text-slate-500">Cargando…</p>}

      {estado && !estado.requiere && (
        <p className="mt-3 text-slate-600">No tienes información pendiente por leer en este acuerdo.</p>
      )}

      {estado?.requiere && (
        <>
          <p className="mt-1 text-sm text-slate-600">
            Lee cada documento y confirma que lo leíste. Tienes hasta el <strong>{fechaLarga(estado.plazo)}</strong>{' '}
            para completarlo.
          </p>

          <p
            className={`mt-4 rounded-lg p-3 text-sm font-medium ${
              estado.faltan === 0
                ? 'bg-green-50 text-green-800'
                : estado.estado === 'vencido'
                  ? 'bg-red-50 text-red-800'
                  : 'bg-amber-50 text-amber-800'
            }`}
          >
            {estado.faltan === 0
              ? '¡Listo! Completaste toda la lectura de tu acuerdo.'
              : `Llevas ${estado.total - estado.faltan} de ${estado.total}.${estado.estado === 'vencido' ? ' El plazo ya venció: complétalo lo antes posible.' : ''}`}
          </p>

          <ul className="mt-4 flex flex-col gap-3">
            {estado.documentos.map((documento) => {
              const leido = Boolean(documento.leidoEn)
              const abierto = abiertos.has(documento.id)
              const claseBoton =
                'rounded-lg border border-marca-700 px-3 py-1.5 text-sm font-semibold text-marca-700 hover:bg-marca-50'
              return (
                <li key={documento.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{documento.titulo}</p>
                      {documento.descripcion && <p className="mt-1 text-sm text-slate-600">{documento.descripcion}</p>}
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${leido ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}
                    >
                      {leido ? 'Leído' : 'Pendiente'}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {esEnlaceInterno(documento.url) ? (
                      <Link
                        to={documento.url}
                        target="_blank"
                        onClick={() => marcarAbierto(documento.id)}
                        className={claseBoton}
                      >
                        {leido ? 'Volver a abrir' : 'Abrir documento'}
                      </Link>
                    ) : (
                      <a
                        href={documento.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => marcarAbierto(documento.id)}
                        className={claseBoton}
                      >
                        {leido ? 'Volver a abrir' : 'Abrir documento'}
                      </a>
                    )}

                    {leido ? (
                      <span className="text-xs text-slate-500">
                        Confirmado el {new Date(documento.leidoEn!).toLocaleString('es')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => confirmarLectura(documento)}
                        disabled={!abierto || confirmando === documento.id}
                        className="rounded-lg bg-marca-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-marca-800 disabled:opacity-50"
                      >
                        {confirmando === documento.id ? 'Guardando…' : 'Ya lo leí'}
                      </button>
                    )}
                  </div>
                  {!leido && !abierto && (
                    <p className="mt-2 text-xs text-slate-500">Primero abre el documento para poder confirmar la lectura.</p>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
