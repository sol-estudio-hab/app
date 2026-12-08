import { useState, type FormEvent } from 'react'
import { generarMesesAcuerdo } from '../../lib/calendario'
import {
  HABITACIONES_KPI,
  MESES,
  claveMes,
  estaOcupado,
  formatoMiles,
  formatoPesos,
  leerPesos,
  matrizIngresos,
  type CeldaIngreso,
  type DatosKpi,
} from '../../lib/kpis'
import EditorCelda from './EditorCelda'
import { CLASE_ENTRADA, type AccionesKpi, type AcuerdoConValor } from './tipos'

interface Props {
  anio: number
  datos: DatosKpi
  acuerdos: AcuerdoConValor[]
  acciones: AccionesKpi
}

interface Seleccion {
  habitacion: string
  indiceMes: number
  celda: CeldaIngreso | null
}

export default function TablaIngresos({ anio, datos, acuerdos, acciones }: Props) {
  const [seleccion, setSeleccion] = useState<Seleccion | null>(null)
  const filas = matrizIngresos(anio, datos.ingresos, datos.comprobantes)
  const totalMes = MESES.map((_, i) => filas.reduce((suma, f) => suma + (f.celdas[i]?.valor ?? 0), 0))
  const total = totalMes.reduce((a, b) => a + b, 0)
  const notas = filas.flatMap((f) =>
    f.celdas.flatMap((c, i) => (c?.nota ? [{ clave: `${f.habitacion}-${i}`, texto: `${MESES[i]} · Hab ${f.habitacion}: ${c.nota}` }] : [])),
  )
  const acuerdosDelAnio = acuerdos
    .filter(
      (a) =>
        HABITACIONES_KPI.includes(a.habitacion) &&
        generarMesesAcuerdo(a.fechaIngreso, a.meses).some((m) => m.mes.startsWith(`${anio}-`)),
    )
    .sort((a, b) => a.habitacion.localeCompare(b.habitacion) || a.fechaIngreso.localeCompare(b.fechaIngreso))

  return (
    <div className="mt-4 flex flex-col gap-4">
      <p className="text-sm text-slate-600">
        Toca una celda para escribir o corregir un valor. ✓ = hay comprobante verificado en la app · ✎ = tiene nota.
      </p>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-right text-sm tabular-nums">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="sticky left-0 bg-slate-50 px-3 py-2 text-left">Hab</th>
              {MESES.map((m) => (
                <th key={m} className="px-1 py-2">
                  {m}
                </th>
              ))}
              <th className="px-2 py-2">Total</th>
              <th className="px-2 py-2">Meses</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.habitacion} className="border-t border-slate-100">
                <th scope="row" className="sticky left-0 bg-white px-3 py-1 text-left">
                  {f.habitacion}
                </th>
                {f.celdas.map((c, i) => (
                  <td key={i} className="p-0.5">
                    <button
                      type="button"
                      onClick={() => setSeleccion({ habitacion: f.habitacion, indiceMes: i, celda: c })}
                      aria-label={`Habitación ${f.habitacion}, ${MESES[i]}: ${c ? formatoPesos(c.valor) : 'sin ingreso'}`}
                      className={`h-9 w-full min-w-16 whitespace-nowrap rounded px-1 text-right hover:ring-2 hover:ring-marca-500 ${
                        c?.faltaValor ? 'bg-amber-100 text-amber-900' : c?.conComprobante ? 'bg-marca-100/60' : ''
                      }`}
                    >
                      {c ? (
                        <>
                          {c.conComprobante && <span className="mr-1 text-xs text-marca-700">✓</span>}
                          {c.faltaValor && c.valor === 0 ? 'sin valor' : formatoMiles(c.valor)}
                          {c.nota && <span className="ml-1 text-xs text-slate-500">✎</span>}
                        </>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </button>
                  </td>
                ))}
                <td className="whitespace-nowrap px-2 py-1 font-semibold">
                  {formatoMiles(f.celdas.reduce((suma, c) => suma + (c?.valor ?? 0), 0))}
                </td>
                <td className="px-2 py-1">{f.celdas.filter(estaOcupado).length}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
            <tr>
              <th scope="row" className="sticky left-0 bg-slate-50 px-3 py-2 text-left">
                Total
              </th>
              {totalMes.map((valor, i) => (
                <td key={i} className="whitespace-nowrap px-1 py-2">
                  {formatoMiles(valor)}
                </td>
              ))}
              <td className="whitespace-nowrap px-2 py-2">{formatoMiles(total)}</td>
              <td className="px-2 py-2">{filas.flatMap((f) => f.celdas).filter(estaOcupado).length}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-right font-bold text-marca-900">Ingreso total {anio}: {formatoPesos(total)}</p>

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

      <div>
        <h2 className="font-bold text-marca-900">Valor mensual por huésped</h2>
        <p className="text-sm text-slate-600">
          Con este valor, cada comprobante que verifiques entra solo a la tabla.
        </p>
        {acuerdosDelAnio.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No hay acuerdos de {anio} en la app.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {acuerdosDelAnio.map((a) => (
              <ValorAcuerdo key={`${a.acuerdoId}-${a.valor}`} acuerdo={a} guardar={acciones.guardarValorAcuerdo} />
            ))}
          </ul>
        )}
      </div>

      {seleccion && (
        <EditorCelda
          titulo={`Hab ${seleccion.habitacion} · ${MESES[seleccion.indiceMes]} ${anio}`}
          ayuda={
            seleccion.celda?.origen === 'comprobante'
              ? 'Este valor viene del comprobante. Si guardas otro, el tuyo lo reemplaza.'
              : undefined
          }
          valorInicial={seleccion.celda && !seleccion.celda.faltaValor ? seleccion.celda.valor : null}
          notaInicial={seleccion.celda?.nota ?? null}
          onGuardar={(valor, nota) =>
            acciones.guardarIngreso({ habitacion: seleccion.habitacion, mes: claveMes(anio, seleccion.indiceMes), valor, nota })
          }
          onQuitar={
            seleccion.celda?.origen === 'digitado'
              ? () => acciones.borrarIngreso(seleccion.habitacion, claveMes(anio, seleccion.indiceMes))
              : undefined
          }
          onCerrar={() => setSeleccion(null)}
        />
      )}
    </div>
  )
}

function ValorAcuerdo({
  acuerdo,
  guardar,
}: {
  acuerdo: AcuerdoConValor
  guardar: AccionesKpi['guardarValorAcuerdo']
}) {
  const [texto, setTexto] = useState(acuerdo.valor === null ? '' : formatoMiles(acuerdo.valor))
  const [estado, setEstado] = useState<'listo' | 'guardando'>('listo')
  const [error, setError] = useState<string | null>(null)
  const cambiado = leerPesos(texto) !== acuerdo.valor

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setEstado('guardando')
    setError(null)
    try {
      await guardar(acuerdo.acuerdoId, leerPesos(texto) || null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.')
    }
    setEstado('listo')
  }

  return (
    <li className="px-3 py-2">
      <form onSubmit={enviar} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto">
          <strong>{acuerdo.habitacion}</strong> · {acuerdo.nombres}
          <span className="text-slate-500">
            {' '}
            (desde {acuerdo.fechaIngreso}, {acuerdo.meses} meses)
          </span>
        </span>
        <input
          inputMode="numeric"
          aria-label={`Valor mensual de ${acuerdo.nombres}`}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Valor mensual"
          className={`${CLASE_ENTRADA} w-36 text-right`}
        />
        <button
          type="submit"
          disabled={!cambiado || estado === 'guardando'}
          className="rounded-lg border border-marca-700 px-3 py-2 font-semibold text-marca-800 disabled:opacity-40"
        >
          Guardar
        </button>
      </form>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </li>
  )
}
