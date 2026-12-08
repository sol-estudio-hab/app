import { type FormEvent, useState } from 'react'
import { limpiarCodigo } from '../lib/segundaClave'

interface Props {
  boton: string
  /** Devuelve el mensaje de error, o null si el código sirvió. */
  onEnviar: (codigo: string) => Promise<string | null>
}

export default function FormularioCodigo({ boton, onEnviar }: Props) {
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setEnviando(true)
    const fallo = await onEnviar(codigo)
    setEnviando(false)
    if (fallo) {
      setError(fallo)
      setCodigo('')
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Código de 6 dígitos
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          value={codigo}
          onChange={(evento) => setCodigo(limpiarCodigo(evento.target.value))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-center font-mono text-2xl font-normal tracking-widest text-slate-900 focus:border-marca-600 focus:outline-none focus:ring-1 focus:ring-marca-600"
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={enviando || codigo.length !== 6}
        className="rounded-lg bg-marca-700 px-4 py-3 font-semibold text-white shadow hover:bg-marca-800 disabled:opacity-60"
      >
        {enviando ? 'Comprobando…' : boton}
      </button>
    </form>
  )
}
