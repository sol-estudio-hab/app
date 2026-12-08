import { useState } from 'react'
import {
  INDICADORES,
  PRIMER_ANIO,
  estadoKpi,
  formatoKpi,
  formatoPesos,
  parametrosDeAnio,
  type DatosKpi,
  type EstadoKpi,
  type ResumenAnio,
  type Indicador,
} from '../../lib/kpis'
import DetalleKpi from './DetalleKpi'

const ESTADOS: Record<
  EstadoKpi,
  { etiqueta: string; insignia: string; celda: string; marca: string }
> = {
  sano: {
    etiqueta: '✓ En rango',
    insignia: 'bg-green-100 text-green-800',
    celda: 'text-green-800',
    marca: '✓',
  },
  alerta: {
    etiqueta: '! Por mejorar',
    insignia: 'bg-amber-100 text-amber-900',
    celda: 'text-amber-800',
    marca: '!',
  },
  referencia: {
    etiqueta: 'Referencia',
    insignia: 'bg-slate-100 text-slate-600',
    celda: 'text-slate-700',
    marca: '',
  },
  'sin-dato': {
    etiqueta: 'Sin dato',
    insignia: 'bg-slate-100 text-slate-500',
    celda: 'text-slate-400',
    marca: '',
  },
}

const CIFRAS_HISTORIA: { etiqueta: string; valor: (r: ResumenAnio) => string }[] = [
  { etiqueta: 'Ingreso total', valor: (r) => formatoPesos(r.ingresoTotal) },
  { etiqueta: 'Pagos operativos', valor: (r) => formatoPesos(r.pagosOperativos) },
  { etiqueta: 'Ingreso neto', valor: (r) => formatoPesos(r.ingresoNeto) },
  {
    etiqueta: 'Neto acumulado',
    valor: (r) => (r.netoAcumulado === null ? '—' : formatoPesos(r.netoAcumulado)),
  },
  { etiqueta: 'Meses ocupados', valor: (r) => String(r.mesesOcupados) },
]

interface Props {
  resumen: ResumenAnio
  /** Todos los años con información, de menor a mayor, para la comparación. */
  historia: ResumenAnio[]
  datos: DatosKpi
  enCurso: boolean
}

export default function Indicadores({ resumen, historia, datos, enCurso }: Props) {
  const [detalle, setDetalle] = useState<Indicador | null>(null)
  const p = parametrosDeAnio(resumen.anio, datos.parametros)
  const faltanConteos =
    resumen.hayDatos &&
    (p.estadias === null || p.renovaciones === null || p.habitaciones_ocupadas === null)

  const cifras: [string, string][] = [
    ['Ingreso total', formatoPesos(resumen.ingresoTotal)],
    ['Pagos operativos', formatoPesos(resumen.pagosOperativos)],
    [`Administración (${p.porcentaje_admin}%)`, formatoPesos(resumen.administracion)],
    ['Total pagos', formatoPesos(resumen.totalPagos)],
    ['Ingreso neto', formatoPesos(resumen.ingresoNeto)],
    ['Meses ocupados', `${resumen.mesesOcupados} de ${resumen.mesesTotales}`],
  ]
  if (resumen.netoAcumulado !== null) {
    const desde = datos.proyecto.acumular_desde ?? PRIMER_ANIO
    cifras.push([`Neto acumulado desde ${desde}`, formatoPesos(resumen.netoAcumulado)])
  }
  if (resumen.porRecuperar !== null)
    cifras.push(['Falta por recuperar', formatoPesos(resumen.porRecuperar)])

  return (
    <div className="mt-4 flex flex-col gap-6">
      {resumen.cerrado && (
        <p className="rounded-lg bg-white p-3 text-sm text-slate-600">
          {resumen.anio} está cerrado: se calcula con los totales del año, sin detalle
          mensual.
        </p>
      )}
      {p.nota && (
        <p className="whitespace-pre-line rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
          <strong>Notas de {resumen.anio}:</strong> {p.nota}
        </p>
      )}
      {enCurso && !resumen.cerrado && (
        <p className="text-sm text-slate-600">
          Año en curso: la ocupación se calcula sobre los 12 meses, así que sube a medida
          que se registran pagos.
        </p>
      )}
      {resumen.comprobantesSinValor > 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Hay {resumen.comprobantesSinValor} comprobante(s) verificado(s) sin valor:
          cuentan como ocupación pero no suman ingreso. Asigna el valor mensual en la
          pestaña Ingresos.
        </p>
      )}
      {faltanConteos && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Faltan habitaciones ocupadas, estadías o renovaciones de {resumen.anio}:
          complétalos en la pestaña “Datos”.
        </p>
      )}

      <p className="-mb-3 text-sm text-slate-600">
        Toca un KPI para ver qué es y cómo se calcula.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {INDICADORES.map((indicador) => {
          const { sigla, nombre, sano, formula } = indicador
          const estado = ESTADOS[estadoKpi(sigla, resumen)]
          return (
            <li key={sigla} className="flex">
              <button
                type="button"
                onClick={() => setDetalle(indicador)}
                aria-haspopup="dialog"
                className="flex w-full flex-col items-stretch justify-start gap-1 rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-marca-500 hover:shadow"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-marca-800">{sigla}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${estado.insignia}`}
                  >
                    {estado.etiqueta}
                  </span>
                </span>
                <span className="text-sm text-slate-600">{nombre}</span>
                <span className="text-2xl font-bold text-slate-900">
                  {formatoKpi(sigla, resumen.kpis[sigla])}
                </span>
                <span className="text-xs text-slate-600">Valor sano: {sano}</span>
                <span className="text-xs text-slate-400">{formula}</span>
              </button>
            </li>
          )
        })}
        {resumen.hayDatos && (
          <li className="rounded-xl border border-marca-100 bg-marca-100/40 p-4">
            <p className="text-sm font-bold text-marca-800">Cifras de {resumen.anio}</p>
            <dl className="mt-2 flex flex-col gap-1 text-sm">
              {cifras.map(([etiqueta, valor]) => (
                <div key={etiqueta} className="flex justify-between gap-3">
                  <dt className="text-slate-600">{etiqueta}</dt>
                  <dd className="whitespace-nowrap font-semibold">{valor}</dd>
                </div>
              ))}
            </dl>
          </li>
        )}
      </ul>

      <div>
        <h2 className="font-bold text-marca-900">Comparación por año</h2>
        <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="sticky left-0 bg-slate-50 px-3 py-2 text-left">KPI</th>
                {historia.map((h) => (
                  <th key={h.anio} className="px-3 py-2">
                    {h.anio}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INDICADORES.map((indicador) => {
                const { sigla, nombre } = indicador
                return (
                  <tr key={sigla} className="border-t border-slate-100">
                    <th
                      scope="row"
                      className="sticky left-0 bg-white px-3 py-2 text-left"
                    >
                      <button
                        type="button"
                        onClick={() => setDetalle(indicador)}
                        aria-haspopup="dialog"
                        title={nombre}
                        className="whitespace-nowrap font-bold text-marca-800 underline decoration-dotted underline-offset-4"
                      >
                        {sigla}
                      </button>
                    </th>
                    {historia.map((h) => {
                      const estado = ESTADOS[estadoKpi(sigla, h)]
                      return (
                        <td
                          key={h.anio}
                          className={`whitespace-nowrap px-3 py-2 ${estado.celda}`}
                        >
                          {formatoKpi(sigla, h.kpis[sigla])}
                          <span className="inline-block w-3 text-xs font-bold">
                            {estado.marca}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
              {CIFRAS_HISTORIA.map(({ etiqueta, valor }) => (
                <tr key={etiqueta} className="border-t border-slate-100 bg-slate-50/60">
                  <th
                    scope="row"
                    className="sticky left-0 whitespace-nowrap bg-slate-50 px-3 py-2 text-left font-medium"
                  >
                    {etiqueta}
                  </th>
                  {historia.map((h) => (
                    <td key={h.anio} className="whitespace-nowrap px-3 py-2">
                      {valor(h)}
                      <span className="inline-block w-3" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs text-slate-500">✓ en rango · ! por mejorar</p>
      </div>

      {detalle && (
        <DetalleKpi
          indicador={detalle}
          resumen={resumen}
          datos={datos}
          onCerrar={() => setDetalle(null)}
        />
      )}
    </div>
  )
}
