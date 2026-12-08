import { useEffect, useRef, useState, type FormEvent } from 'react'
import { formatoMiles, leerPesos } from '../../lib/kpis'
import { CLASE_BOTON, CLASE_ENTRADA } from './tipos'

interface Props {
  titulo: string
  ayuda?: string
  valorInicial: number | null
  notaInicial: string | null
  onGuardar: (valor: number, nota: string | null) => Promise<void>
  /** Presente solo si hay un registro que se pueda quitar. */
  onQuitar?: () => Promise<void>
  onCerrar: () => void
}

/** Ventana para escribir el valor y la nota de una celda. */
export default function EditorCelda({ titulo, ayuda, valorInicial, notaInicial, onGuardar, onQuitar, onCerrar }: Props) {
  const ventana = useRef<HTMLDialogElement>(null)
  const [valor, setValor] = useState(valorInicial === null ? '' : formatoMiles(valorInicial))
  const [nota, setNota] = useState(notaInicial ?? '')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ventana.current?.open) ventana.current?.showModal()
  }, [])

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true)
    setError(null)
    try {
      await accion()
      onCerrar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.')
      setOcupado(false)
    }
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const numero = leerPesos(valor)
    if (numero === null) {
      setError('Escribe un valor (puede ser 0).')
      return
    }
    void ejecutar(() => onGuardar(numero, nota.trim() || null))
  }

  return (
    <dialog
      ref={ventana}
      onClose={onCerrar}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-xl p-5 text-slate-800 shadow-xl backdrop:bg-slate-900/40"
    >
      <form onSubmit={enviar} className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-marca-900">{titulo}</h2>
        {ayuda && <p className="text-sm text-slate-500">{ayuda}</p>}
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Valor (COP)
          <input
            autoFocus
            inputMode="numeric"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={CLASE_ENTRADA}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Nota (opcional)
          <textarea
            rows={3}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Motivo del pago"
            className={CLASE_ENTRADA}
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {onQuitar && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => void ejecutar(onQuitar)}
              className="mr-auto text-sm font-medium text-red-700 underline"
            >
              Quitar
            </button>
          )}
          <button type="button" onClick={onCerrar} className="text-sm font-medium text-slate-600 underline">
            Cancelar
          </button>
          <button type="submit" disabled={ocupado} className={CLASE_BOTON}>
            {ocupado ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
