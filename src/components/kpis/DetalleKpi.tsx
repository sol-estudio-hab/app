import { useEffect, useRef } from 'react'
import { calculoKpi, type DatosKpi, type Indicador, type ResumenAnio } from '../../lib/kpis'
import { CLASE_BOTON } from './tipos'

interface Props {
  indicador: Indicador
  resumen: ResumenAnio
  datos: DatosKpi
  onCerrar: () => void
}

/** Ventana que explica un KPI: qué es, para qué sirve y cómo salió el valor del año. */
export default function DetalleKpi({ indicador, resumen, datos, onCerrar }: Props) {
  const ventana = useRef<HTMLDialogElement>(null)
  const calculo = calculoKpi(indicador.sigla, resumen, datos)

  useEffect(() => {
    if (!ventana.current?.open) ventana.current?.showModal()
  }, [])

  const bloques = [
    { titulo: 'Qué es', texto: indicador.que },
    { titulo: 'Para qué sirve', texto: indicador.sirve },
    { titulo: 'Cómo se calcula', texto: indicador.formula },
    {
      titulo: `Con los datos de ${resumen.anio}`,
      texto: calculo ?? `No se puede calcular con los datos de ${resumen.anio}.`,
    },
    { titulo: 'Valor sano', texto: indicador.sano },
  ]

  return (
    <dialog
      ref={ventana}
      onClose={onCerrar}
      // Un clic sobre el fondo oscuro llega al propio <dialog>, no a su contenido.
      onClick={(e) => e.target === ventana.current && onCerrar()}
      aria-labelledby="titulo-kpi"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl p-0 text-slate-800 shadow-xl backdrop:bg-slate-900/40"
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 id="titulo-kpi" className="text-lg font-bold text-marca-900">
          {indicador.sigla} · {indicador.nombre}
        </h2>
        <dl className="flex flex-col gap-3 text-sm">
          {bloques.map((b) => (
            <div key={b.titulo}>
              <dt className="font-semibold text-marca-800">{b.titulo}</dt>
              <dd className="text-slate-700">{b.texto}</dd>
            </div>
          ))}
        </dl>
        <button type="button" autoFocus onClick={onCerrar} className={`${CLASE_BOTON} self-end`}>
          Cerrar
        </button>
      </div>
    </dialog>
  )
}
