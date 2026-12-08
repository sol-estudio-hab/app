import { useState, type FormEvent } from 'react'
import { PRIMER_ANIO, formatoMiles, leerPesos, type Proyecto } from '../../lib/kpis'
import { CLASE_BOTON, CLASE_ENTRADA, type AccionesKpi } from './tipos'

interface Props {
  proyecto: Proyecto
  guardar: AccionesKpi['guardarProyecto']
}

/** Datos que se escriben una sola vez y valen para todos los años. */
export default function DatosProyecto({ proyecto, guardar }: Props) {
  const [inversion, setInversion] = useState(
    proyecto.inversion_inicial === null ? '' : formatoMiles(proyecto.inversion_inicial),
  )
  const [desde, setDesde] = useState(String(proyecto.acumular_desde ?? PRIMER_ANIO))
  const [mensaje, setMensaje] = useState<{ texto: string; error: boolean } | null>(null)
  const [guardando, setGuardando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setGuardando(true)
    setMensaje(null)
    try {
      await guardar({ inversion_inicial: leerPesos(inversion) || null, acumular_desde: Number(desde) })
      setMensaje({ texto: 'Guardado.', error: false })
    } catch (e) {
      setMensaje({ texto: e instanceof Error ? e.message : 'No se pudo guardar.', error: true })
    }
    setGuardando(false)
  }

  return (
    <form onSubmit={enviar} className="flex w-full max-w-md flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="font-bold text-marca-900">Datos del proyecto</h2>
      <p className="text-xs text-slate-500">Valen para todos los años.</p>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Inversión inicial (COP)
        <input inputMode="numeric" value={inversion} onChange={(e) => setInversion(e.target.value)} className={CLASE_ENTRADA} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Sumar ganancias desde el año
        <input type="number" min={2018} max={2100} required value={desde} onChange={(e) => setDesde(e.target.value)} className={CLASE_ENTRADA} />
        <span className="text-xs font-normal text-slate-500">
          Para el ROI. Un año cuya pérdida ya está dentro de la inversión no se suma otra vez.
        </span>
      </label>
      <button type="submit" disabled={guardando} className={`${CLASE_BOTON} self-start`}>
        {guardando ? 'Guardando…' : 'Guardar datos del proyecto'}
      </button>
      {mensaje && <p className={`text-sm ${mensaje.error ? 'text-red-600' : 'text-green-700'}`}>{mensaje.texto}</p>}
    </form>
  )
}
