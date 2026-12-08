import { useState } from 'react'
import { PRIMER_ANIO, parametrosDeAnio, resumenAnio, type DatosKpi } from '../../lib/kpis'
import DatosAnio from './DatosAnio'
import DatosProyecto from './DatosProyecto'
import Indicadores from './Indicadores'
import TablaIngresos from './TablaIngresos'
import TablaPagos from './TablaPagos'
import { CLASE_ENTRADA, type AccionesKpi, type AcuerdoConValor } from './tipos'

const PESTANAS = [
  { id: 'indicadores', etiqueta: 'Indicadores' },
  { id: 'ingresos', etiqueta: 'Ingresos' },
  { id: 'pagos', etiqueta: 'Pagos' },
  { id: 'datos', etiqueta: 'Datos' },
] as const

interface Props {
  datos: DatosKpi
  acuerdos: AcuerdoConValor[]
  acciones: AccionesKpi
  anioActual: number
}

export default function VistaKpis({ datos, acuerdos, acciones, anioActual }: Props) {
  const [anio, setAnio] = useState(anioActual)
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]['id']>('indicadores')

  const anios = Array.from({ length: anioActual + 1 - PRIMER_ANIO + 1 }, (_, i) => PRIMER_ANIO + i)
  const historia = anios
    .map((a) => resumenAnio(a, datos))
    .filter((r) => r.hayDatos)

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-marca-900">KPIs</h1>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          Año
          <select value={anio} onChange={(e) => setAnio(Number(e.target.value))} className={CLASE_ENTRADA}>
            {anios.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div role="tablist" className="mt-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={pestana === p.id}
            onClick={() => setPestana(p.id)}
            className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold ${
              pestana === p.id ? 'border-marca-700 text-marca-800' : 'border-transparent text-slate-500'
            }`}
          >
            {p.etiqueta}
          </button>
        ))}
      </div>

      {(pestana === 'ingresos' || pestana === 'pagos') && resumenAnio(anio, datos).cerrado && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Los indicadores de {anio} usan los totales del cierre. Lo que registres aquí no los cambia hasta que borres
          esos totales en la pestaña “Datos”.
        </p>
      )}

      {pestana === 'indicadores' && (
        <Indicadores
          resumen={resumenAnio(anio, datos)}
          historia={historia}
          datos={datos}
          enCurso={anio === anioActual}
        />
      )}
      {pestana === 'ingresos' && <TablaIngresos anio={anio} datos={datos} acuerdos={acuerdos} acciones={acciones} />}
      {pestana === 'pagos' && <TablaPagos anio={anio} datos={datos} acciones={acciones} />}
      {pestana === 'datos' && (
        <div className="mt-4 flex flex-col items-start gap-4 md:flex-row">
          <DatosProyecto proyecto={datos.proyecto} guardar={acciones.guardarProyecto} />
          <DatosAnio key={anio} parametros={parametrosDeAnio(anio, datos.parametros)} guardar={acciones.guardarParametros} />
        </div>
      )}
    </section>
  )
}
