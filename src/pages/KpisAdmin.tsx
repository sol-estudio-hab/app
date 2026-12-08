import { useCallback, useEffect, useState } from 'react'
import type { AccionesKpi, AcuerdoConValor } from '../components/kpis/tipos'
import VistaKpis from '../components/kpis/VistaKpis'
import type { DatosKpi, Gasto, IngresoManual, ParametrosAnio, Proyecto } from '../lib/kpis'
import { getSupabase } from '../lib/supabase'

interface RespuestaSupabase {
  data: unknown
  error: { message: string } | null
}

/** Trae todas las filas: Supabase entrega máximo 1000 por consulta. */
async function todas<T>(pagina: (desde: number, hasta: number) => PromiseLike<RespuestaSupabase>): Promise<T[]> {
  const filas: T[] = []
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await pagina(desde, desde + 999)
    if (error) throw new Error(error.message)
    const lote = (data as T[]) ?? []
    filas.push(...lote)
    if (lote.length < 1000) return filas
  }
}

interface FilaAcuerdo {
  id: string
  fecha_ingreso: string
  meses_acuerdo: number
  huespedes: { nombres: string; numero_habitacion: string } | null
}

async function cargarTodo(): Promise<{ datos: DatosKpi; acuerdos: AcuerdoConValor[] }> {
  const supabase = getSupabase()
  const [proyectos, ingresos, gastos, parametros, filasAcuerdos, valores, pagos] = await Promise.all([
    todas<Proyecto>((d, h) =>
      supabase.from('kpi_proyecto').select('inversion_inicial, acumular_desde').range(d, h),
    ),
    todas<IngresoManual>((d, h) =>
      supabase.from('ingresos_manuales').select('*').order('mes').order('habitacion').range(d, h),
    ),
    todas<Gasto>((d, h) => supabase.from('gastos').select('*').order('mes').order('categoria').range(d, h)),
    todas<ParametrosAnio>((d, h) => supabase.from('kpi_anual').select('*').order('anio').range(d, h)),
    todas<FilaAcuerdo>((d, h) =>
      supabase
        .from('acuerdos')
        .select('id, fecha_ingreso, meses_acuerdo, huespedes(nombres, numero_habitacion)')
        .order('id')
        .range(d, h),
    ),
    todas<{ acuerdo_id: string; valor_mensual: number }>((d, h) =>
      supabase.from('acuerdos_valor').select('*').order('acuerdo_id').range(d, h),
    ),
    todas<{ acuerdo_id: string; mes_pagado: string }>((d, h) =>
      supabase.from('pagos').select('acuerdo_id, mes_pagado').eq('estado', 'verificado').order('id').range(d, h),
    ),
  ])

  const valorPorAcuerdo = new Map(valores.map((v) => [v.acuerdo_id, v.valor_mensual]))
  const acuerdos: AcuerdoConValor[] = filasAcuerdos.map((a) => ({
    acuerdoId: a.id,
    habitacion: a.huespedes?.numero_habitacion ?? '',
    nombres: a.huespedes?.nombres ?? '',
    fechaIngreso: a.fecha_ingreso,
    meses: a.meses_acuerdo,
    valor: valorPorAcuerdo.get(a.id) ?? null,
  }))
  const acuerdoPorId = new Map(acuerdos.map((a) => [a.acuerdoId, a]))

  return {
    acuerdos,
    datos: {
      proyecto: proyectos[0] ?? { inversion_inicial: null, acumular_desde: null },
      ingresos,
      gastos,
      parametros: parametros.map((p) => ({ ...p, porcentaje_admin: Number(p.porcentaje_admin) })),
      comprobantes: pagos.map((p) => {
        const acuerdo = acuerdoPorId.get(p.acuerdo_id)
        return { mes: p.mes_pagado, habitacion: acuerdo?.habitacion ?? '', valor: acuerdo?.valor ?? null }
      }),
    },
  }
}

function lanzar({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message)
}

export default function KpisAdmin() {
  const [estado, setEstado] = useState<{ datos: DatosKpi; acuerdos: AcuerdoConValor[] } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    try {
      setEstado(await cargarTodo())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos.')
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const acciones: AccionesKpi = {
    async guardarIngreso(ingreso) {
      lanzar(await getSupabase().from('ingresos_manuales').upsert(ingreso))
      await cargar()
    },
    async borrarIngreso(habitacion, mes) {
      lanzar(await getSupabase().from('ingresos_manuales').delete().eq('habitacion', habitacion).eq('mes', mes))
      await cargar()
    },
    async guardarGasto(gasto) {
      lanzar(await getSupabase().from('gastos').upsert(gasto))
      await cargar()
    },
    async borrarGasto(mes, categoria) {
      lanzar(await getSupabase().from('gastos').delete().eq('mes', mes).eq('categoria', categoria))
      await cargar()
    },
    async guardarValorAcuerdo(acuerdoId, valor) {
      const tabla = getSupabase().from('acuerdos_valor')
      lanzar(
        valor === null
          ? await tabla.delete().eq('acuerdo_id', acuerdoId)
          : await tabla.upsert({ acuerdo_id: acuerdoId, valor_mensual: valor }),
      )
      await cargar()
    },
    async guardarParametros(parametros) {
      lanzar(await getSupabase().from('kpi_anual').upsert(parametros))
      await cargar()
    },
    async guardarProyecto(proyecto) {
      lanzar(await getSupabase().from('kpi_proyecto').upsert({ id: true, ...proyecto }))
      await cargar()
    },
  }

  return (
    <>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {estado ? (
        <VistaKpis
          datos={estado.datos}
          acuerdos={estado.acuerdos}
          acciones={acciones}
          anioActual={new Date().getFullYear()}
        />
      ) : (
        !error && <p className="mt-16 text-center text-slate-500">Cargando…</p>
      )}
    </>
  )
}
