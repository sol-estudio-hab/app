import { useState } from 'react'
import {
  CATEGORIAS_GASTO,
  MESES,
  claveMes,
  formatoMiles,
  formatoPesos,
  type CategoriaGasto,
  type DatosKpi,
} from '../../lib/kpis'
import EditorCelda from './EditorCelda'
import type { AccionesKpi } from './tipos'

interface Props {
  anio: number
  datos: DatosKpi
  acciones: AccionesKpi
}

export default function TablaPagos({ anio, datos, acciones }: Props) {
  const [seleccion, setSeleccion] = useState<{ indiceMes: number; categoria: CategoriaGasto } | null>(null)

  const buscar = (indiceMes: number, categoria: CategoriaGasto) =>
    datos.gastos.find((g) => g.mes === claveMes(anio, indiceMes) && g.categoria === categoria)

  const totalCategoria = CATEGORIAS_GASTO.map((c) =>
    MESES.reduce((suma, _, i) => suma + (buscar(i, c.id)?.valor ?? 0), 0),
  )
  const total = totalCategoria.reduce((a, b) => a + b, 0)
  const notas = MESES.flatMap((mes, i) =>
    CATEGORIAS_GASTO.flatMap((c) => {
      const gasto = buscar(i, c.id)
      return gasto?.nota
        ? [{ clave: `${i}-${c.id}`, texto: `${mes} · ${c.etiqueta} (${formatoPesos(gasto.valor)}): ${gasto.nota}` }]
        : []
    }),
  )
  const actual = seleccion && buscar(seleccion.indiceMes, seleccion.categoria)

  return (
    <div className="mt-4 flex flex-col gap-4">
      <p className="text-sm text-slate-600">
        Toca una celda para registrar un pago y, si quieres, explicar el motivo. ✎ = tiene nota.
      </p>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-right text-sm tabular-nums">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="sticky left-0 bg-slate-50 px-3 py-2 text-left">Mes</th>
              {CATEGORIAS_GASTO.map((c) => (
                <th key={c.id} className="px-2 py-2">
                  {c.etiqueta}
                </th>
              ))}
              <th className="px-3 py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {MESES.map((mes, i) => (
              <tr key={mes} className="border-t border-slate-100">
                <th scope="row" className="sticky left-0 bg-white px-3 py-1 text-left">
                  {mes}
                </th>
                {CATEGORIAS_GASTO.map((c) => {
                  const gasto = buscar(i, c.id)
                  return (
                    <td key={c.id} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => setSeleccion({ indiceMes: i, categoria: c.id })}
                        aria-label={`${c.etiqueta}, ${mes}: ${gasto ? formatoPesos(gasto.valor) : 'sin registro'}`}
                        title={gasto?.nota ?? undefined}
                        className="h-9 w-full min-w-20 whitespace-nowrap rounded px-2 text-right hover:ring-2 hover:ring-marca-500"
                      >
                        {gasto ? formatoMiles(gasto.valor) : <span className="text-slate-300">—</span>}
                        {gasto?.nota && <span className="ml-1 text-xs text-slate-500">✎</span>}
                      </button>
                    </td>
                  )
                })}
                <td className="whitespace-nowrap px-3 py-1 font-semibold">
                  {formatoMiles(CATEGORIAS_GASTO.reduce((suma, c) => suma + (buscar(i, c.id)?.valor ?? 0), 0))}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
            <tr>
              <th scope="row" className="sticky left-0 bg-slate-50 px-3 py-2 text-left">
                Total
              </th>
              {totalCategoria.map((valor, i) => (
                <td key={i} className="whitespace-nowrap px-2 py-2">
                  {formatoMiles(valor)}
                </td>
              ))}
              <td className="whitespace-nowrap px-3 py-2">{formatoMiles(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-right font-bold text-marca-900">
        Pagos registrados {anio}: {formatoPesos(total)}
      </p>

      {notas.length > 0 && (
        <div>
          <h2 className="font-bold text-marca-900">Notas</h2>
          <ul className="mt-1 list-disc pl-5 text-sm text-slate-700">
            {notas.map((n) => (
              <li key={n.clave}>{n.texto}</li>
            ))}
          </ul>
        </div>
      )}

      {seleccion && (
        <EditorCelda
          titulo={`${CATEGORIAS_GASTO.find((c) => c.id === seleccion.categoria)!.etiqueta} · ${MESES[seleccion.indiceMes]} ${anio}`}
          valorInicial={actual?.valor ?? null}
          notaInicial={actual?.nota ?? null}
          onGuardar={(valor, nota) =>
            acciones.guardarGasto({
              mes: claveMes(anio, seleccion.indiceMes),
              categoria: seleccion.categoria,
              valor,
              nota,
            })
          }
          onQuitar={
            actual ? () => acciones.borrarGasto(claveMes(anio, seleccion.indiceMes), seleccion.categoria) : undefined
          }
          onCerrar={() => setSeleccion(null)}
        />
      )}
    </div>
  )
}
