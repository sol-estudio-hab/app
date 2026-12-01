import type { ReactNode } from 'react'

interface Props {
  marcada: boolean
  onCambio: (marcada: boolean) => void
  disabled?: boolean
  children: ReactNode
}

/** Casilla de aceptación obligatoria (nunca viene marcada). El texto puede llevar enlaces. */
export default function CasillaAceptacion({ marcada, onCambio, disabled, children }: Props) {
  return (
    <label className="flex items-start gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        required
        checked={marcada}
        disabled={disabled}
        onChange={(evento) => onCambio(evento.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0"
      />
      <span>{children}</span>
    </label>
  )
}
