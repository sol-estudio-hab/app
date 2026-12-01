import { type FormEvent, useCallback, useEffect, useState } from 'react'
import {
  type DocumentoLectura,
  fechaLarga,
  urlValida,
} from '../lib/lecturas'
import { estadoLecturas, fechaColombia, plazoLecturas } from '../../supabase/functions/_shared/lecturas'
import { getSupabase } from '../lib/supabase'

interface FilaProgreso {
  id: string
  fecha_ingreso: string
  creado_en: string
  huespedes: { nombres: string; numero_habitacion: string }
  acuerdo_lecturas: { documento_id: string; leido_en: string }[]
}

const CLASE_INPUT =
  'rounded-lg border border-slate-300 px-3 py-2 font-normal text-slate-900 focus:border-marca-600 focus:outline-none focus:ring-1 focus:ring-marca-600'

export default function LecturasAdmin() {
  const [documentos, setDocumentos] = useState<DocumentoLectura[] | null>(null)
  const [progreso, setProgreso] = useState<FilaProgreso[]>([])
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [url, setUrl] = useState('')
  const [orden, setOrden] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    const supabase = getSupabase()
    const [documentosRes, progresoRes] = await Promise.all([
      supabase.from('lecturas_documentos').select('*').order('orden').order('creado_en'),
      supabase
        .from('acuerdos')
        .select(
          'id, fecha_ingreso, creado_en, huespedes!inner(nombres, numero_habitacion, activo), acuerdo_lecturas(documento_id, leido_en)',
        )
        .eq('estado', 'activo')
        .eq('requiere_lecturas', true)
        .eq('huespedes.activo', true),
    ])
    if (documentosRes.error || progresoRes.error) {
      setError('No se pudo cargar la información. ¿Ya se aplicó la migración 0022?')
      return
    }
    setDocumentos((documentosRes.data as DocumentoLectura[]) ?? [])
    setProgreso((progresoRes.data as unknown as FilaProgreso[]) ?? [])
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  function limpiarFormulario() {
    setEditandoId(null)
    setTitulo('')
    setDescripcion('')
    setUrl('')
    setOrden('')
  }

  function editar(documento: DocumentoLectura) {
    setEditandoId(documento.id)
    setTitulo(documento.titulo)
    setDescripcion(documento.descripcion ?? '')
    setUrl(documento.url)
    setOrden(String(documento.orden))
    setAviso(null)
    setError(null)
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setAviso(null)
    if (!titulo.trim()) return setError('El título es obligatorio.')
    if (!urlValida(url)) {
      return setError('El enlace debe empezar por https://, http:// o por «/» si es una página de la app.')
    }
    const ordenNumero = orden.trim() === '' ? 0 : Number(orden)
    if (!Number.isInteger(ordenNumero)) return setError('El orden debe ser un número entero.')

    setGuardando(true)
    const datos = {
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || null,
      url: url.trim(),
      orden: ordenNumero,
    }
    const supabase = getSupabase()
    const { error: errorGuardar } = editandoId
      ? await supabase.from('lecturas_documentos').update(datos).eq('id', editandoId)
      : await supabase.from('lecturas_documentos').insert(datos)
    setGuardando(false)
    if (errorGuardar) {
      setError('No se pudo guardar el documento.')
      return
    }
    setAviso(editandoId ? 'Documento actualizado.' : 'Documento agregado. Ya es obligatorio para los acuerdos nuevos.')
    limpiarFormulario()
    await cargar()
  }

  async function alternarActivo(documento: DocumentoLectura) {
    setError(null)
    setAviso(null)
    const { error: errorActualizar } = await getSupabase()
      .from('lecturas_documentos')
      .update({ activo: !documento.activo })
      .eq('id', documento.id)
    if (errorActualizar) setError('No se pudo cambiar el estado del documento.')
    await cargar()
  }

  async function eliminar(documento: DocumentoLectura) {
    if (!window.confirm(`¿Eliminar «${documento.titulo}»? Solo se puede si nadie lo ha leído; si no, desactívalo.`)) return
    setError(null)
    setAviso(null)
    const { error: errorBorrar } = await getSupabase().from('lecturas_documentos').delete().eq('id', documento.id)
    if (errorBorrar) setError('No se pudo eliminar: ya hay lecturas confirmadas. Desactívalo en su lugar.')
    await cargar()
  }

  const activos = (documentos ?? []).filter((d) => d.activo)
  const hoy = fechaColombia()
  const filas = progreso
    .map((fila) => {
      const leidas = new Set(fila.acuerdo_lecturas.map((l) => l.documento_id))
      const faltan = activos.filter((d) => !leidas.has(d.id)).length
      const plazo = plazoLecturas(fila.fecha_ingreso, fila.creado_en)
      return { fila, faltan, plazo, estado: estadoLecturas({ faltan, plazo, hoy }) }
    })
    .sort((a, b) => a.plazo.localeCompare(b.plazo))

  return (
    <section>
      <h1 className="text-xl font-bold text-marca-900">Lecturas de ingreso</h1>
      <p className="mt-1 text-sm text-slate-600">
        Documentos que cada huésped debe leer y confirmar en los 5 días siguientes al inicio de su acuerdo. Aplica a los
        acuerdos nuevos; los que ya existían no se exigen. Si falta algo, se le avisa por correo, WhatsApp, push y en la
        app. Mientras no haya documentos activos no se exige ni se avisa nada.
      </p>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {aviso && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{aviso}</p>}

      <h2 className="mt-6 text-lg font-semibold text-marca-900">Documentos</h2>
      {!documentos && !error && <p className="mt-2 text-slate-500">Cargando…</p>}
      {documentos?.length === 0 && <p className="mt-2 text-sm text-slate-600">Todavía no hay documentos.</p>}
      <ul className="mt-2 flex flex-col gap-2">
        {documentos?.map((documento) => (
          <li key={documento.id} className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">
                  {documento.orden}. {documento.titulo}
                </p>
                {documento.descripcion && <p className="text-sm text-slate-600">{documento.descripcion}</p>}
                <a
                  href={documento.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-xs text-marca-700 underline"
                >
                  {documento.url}
                </a>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${documento.activo ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}
              >
                {documento.activo ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              <button type="button" onClick={() => editar(documento)} className="text-marca-700 underline">
                Editar
              </button>
              <button type="button" onClick={() => alternarActivo(documento)} className="text-marca-700 underline">
                {documento.activo ? 'Desactivar' : 'Activar'}
              </button>
              <button type="button" onClick={() => eliminar(documento)} className="text-red-600 underline">
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={guardar} className="mt-4 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <h3 className="font-semibold text-slate-900">{editandoId ? 'Editar documento' : 'Agregar documento'}</h3>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Título
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} className={CLASE_INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Descripción (opcional)
          <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={CLASE_INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Enlace (Drive u otra página)
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://drive.google.com/…"
            className={CLASE_INPUT}
          />
          <span className="text-xs font-normal text-slate-500">
            En Drive, comparte el archivo con «Cualquier persona con el enlace» para que los huéspedes puedan abrirlo.
            Para una página de la app usa una ruta que empiece por «/».
          </span>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Orden (menor sale primero)
          <input
            type="number"
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            className={`${CLASE_INPUT} w-32`}
          />
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={guardando}
            className="rounded-lg bg-marca-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marca-800 disabled:opacity-60"
          >
            {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Agregar'}
          </button>
          {editandoId && (
            <button
              type="button"
              onClick={limpiarFormulario}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <h2 className="mt-8 text-lg font-semibold text-marca-900">Avance de los huéspedes</h2>
      {filas.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">
          No hay acuerdos activos que exijan la lectura. Los acuerdos nuevos la exigen desde que hay documentos activos.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {filas.map(({ fila, faltan, plazo, estado }) => (
            <li key={fila.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">
                  H{fila.huespedes.numero_habitacion} — {fila.huespedes.nombres}
                </p>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    estado === 'completo'
                      ? 'bg-green-100 text-green-800'
                      : estado === 'vencido'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {estado === 'completo'
                    ? 'Completo'
                    : estado === 'vencido'
                      ? `Vencido (${faltan} pendiente${faltan === 1 ? '' : 's'})`
                      : `En plazo (${faltan} pendiente${faltan === 1 ? '' : 's'})`}
                </span>
              </div>
              <p className="text-xs text-slate-500">Plazo: hasta el {fechaLarga(plazo)}</p>
              {fila.acuerdo_lecturas.length > 0 && (
                <ul className="mt-1 text-xs text-slate-600">
                  {activos
                    .map((d) => ({ d, lectura: fila.acuerdo_lecturas.find((l) => l.documento_id === d.id) }))
                    .filter((x) => x.lectura)
                    .map(({ d, lectura }) => (
                      <li key={d.id}>
                        ✓ {d.titulo} — {new Date(lectura!.leido_en).toLocaleString('es')}
                      </li>
                    ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
