import type { Gasto, IngresoManual, CategoriaGasto, ParametrosAnio, Proyecto } from '../../lib/kpis'

export interface AcuerdoConValor {
  acuerdoId: string
  habitacion: string
  nombres: string
  fechaIngreso: string
  meses: number
  valor: number | null
}

/** Escrituras de la pantalla de KPIs. Lanzan un Error con el mensaje si fallan. */
export interface AccionesKpi {
  guardarIngreso: (ingreso: IngresoManual) => Promise<void>
  borrarIngreso: (habitacion: string, mes: string) => Promise<void>
  guardarGasto: (gasto: Gasto) => Promise<void>
  borrarGasto: (mes: string, categoria: CategoriaGasto) => Promise<void>
  guardarValorAcuerdo: (acuerdoId: string, valor: number | null) => Promise<void>
  guardarParametros: (parametros: ParametrosAnio) => Promise<void>
  guardarProyecto: (proyecto: Proyecto) => Promise<void>
}

export const CLASE_ENTRADA =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal focus:border-marca-600 focus:outline-none focus:ring-1 focus:ring-marca-600'

export const CLASE_BOTON =
  'rounded-lg bg-marca-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marca-800 disabled:opacity-60'
