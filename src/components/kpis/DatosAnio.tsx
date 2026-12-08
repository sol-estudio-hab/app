import { useState, type FormEvent } from 'react'
import { formatoMiles, leerPesos, type ParametrosAnio } from '../../lib/kpis'
import { CLASE_BOTON, CLASE_ENTRADA, type AccionesKpi } from './tipos'

interface Props {
  parametros: ParametrosAnio
  guardar: AccionesKpi['guardarParametros']
}

const aTexto = (n: number | null) => (n === null ? '' : String(n))
const aNumero = (texto: string) => (texto.trim() === '' ? null : Number(texto))
const aPesos = (n: number | null) => (n === null ? '' : formatoMiles(n))

/** Cifras del año que no salen de las tablas de ingresos y pagos. */
export default function DatosAnio({ parametros, guardar }: Props) {
  const [unidades, setUnidades] = useState(aTexto(parametros.unidades))
  const [ocupadas, setOcupadas] = useState(aTexto(parametros.habitaciones_ocupadas))
  const [estadias, setEstadias] = useState(aTexto(parametros.estadias))
  const [renovaciones, setRenovaciones] = useState(aTexto(parametros.renovaciones))
  const [porcentaje, setPorcentaje] = useState(aTexto(parametros.porcentaje_admin))
  const [variosOperativo, setVariosOperativo] = useState(parametros.varios_es_operativo)
  const [cierreIngreso, setCierreIngreso] = useState(aPesos(parametros.cierre_ingreso_total))
  const [cierrePagos, setCierrePagos] = useState(aPesos(parametros.cierre_pagos_operativos))
  const [cierreMeses, setCierreMeses] = useState(aTexto(parametros.cierre_meses_ocupados))
  const [nota, setNota] = useState(parametros.nota ?? '')
  const [mensaje, setMensaje] = useState<{ texto: string; error: boolean } | null>(null)
  const [guardando, setGuardando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const cierre = [leerPesos(cierreIngreso), leerPesos(cierrePagos), aNumero(cierreMeses)]
    if (cierre.some((v) => v === null) && cierre.some((v) => v !== null)) {
      setMensaje({ texto: 'Para un año cerrado llena los tres totales, o déjalos todos vacíos.', error: true })
      return
    }
    setGuardando(true)
    setMensaje(null)
    try {
      await guardar({
        ...parametros,
        unidades: Number(unidades),
        habitaciones_ocupadas: aNumero(ocupadas),
        estadias: aNumero(estadias),
        renovaciones: aNumero(renovaciones),
        porcentaje_admin: Number(porcentaje),
        varios_es_operativo: variosOperativo,
        cierre_ingreso_total: cierre[0],
        cierre_pagos_operativos: cierre[1],
        cierre_meses_ocupados: cierre[2],
        nota: nota.trim() || null,
      })
      setMensaje({ texto: 'Guardado.', error: false })
    } catch (e) {
      setMensaje({ texto: e instanceof Error ? e.message : 'No se pudo guardar.', error: true })
    }
    setGuardando(false)
  }

  const campos = [
    { etiqueta: 'Unidades (habitaciones arrendables)', valor: unidades, cambiar: setUnidades, min: 1, requerido: true },
    { etiqueta: 'Habitaciones ocupadas en el año', valor: ocupadas, cambiar: setOcupadas, min: 0, requerido: false },
    { etiqueta: 'Número de estadías (personas)', valor: estadias, cambiar: setEstadias, min: 0, requerido: false },
    { etiqueta: 'Renovaciones', valor: renovaciones, cambiar: setRenovaciones, min: 0, requerido: false },
    { etiqueta: 'Administración (% sobre ingreso − pagos operativos)', valor: porcentaje, cambiar: setPorcentaje, min: 0, requerido: true },
  ]

  return (
    <form onSubmit={enviar} className="flex w-full max-w-md flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="font-bold text-marca-900">Datos de {parametros.anio}</h2>
      {campos.map((c) => (
        <label key={c.etiqueta} className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          {c.etiqueta}
          <input
            type="number"
            min={c.min}
            required={c.requerido}
            value={c.valor}
            onChange={(e) => c.cambiar(e.target.value)}
            className={CLASE_ENTRADA}
          />
        </label>
      ))}
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={variosOperativo}
          onChange={(e) => setVariosOperativo(e.target.checked)}
          className="mt-1"
        />
        Contar la columna “Varios” como pago operativo
      </label>
      <fieldset className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3">
        <legend className="px-1 text-sm font-bold text-marca-900">Totales de un año cerrado</legend>
        <p className="text-xs text-slate-500">
          Solo para años sin detalle mensual. Déjalos vacíos para calcular con las tablas de Ingresos y Pagos.
        </p>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Ingreso total del año (COP)
          <input inputMode="numeric" value={cierreIngreso} onChange={(e) => setCierreIngreso(e.target.value)} className={CLASE_ENTRADA} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Pagos operativos del año (COP)
          <input inputMode="numeric" value={cierrePagos} onChange={(e) => setCierrePagos(e.target.value)} className={CLASE_ENTRADA} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Meses ocupados
          <input type="number" min={0} value={cierreMeses} onChange={(e) => setCierreMeses(e.target.value)} className={CLASE_ENTRADA} />
        </label>
      </fieldset>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Notas del año
        <textarea rows={4} value={nota} onChange={(e) => setNota(e.target.value)} className={CLASE_ENTRADA} />
      </label>
      <button type="submit" disabled={guardando} className={`${CLASE_BOTON} self-start`}>
        {guardando ? 'Guardando…' : 'Guardar datos del año'}
      </button>
      {mensaje && <p className={`text-sm ${mensaje.error ? 'text-red-600' : 'text-green-700'}`}>{mensaje.texto}</p>}
    </form>
  )
}
