interface Props {
  marcada: boolean
  onCambio: (marcada: boolean) => void
  /** Para el panel admin, donde se registra una autorización que dio el huésped. */
  paraAdmin?: boolean
  disabled?: boolean
}

/** Autorización para recibir avisos por WhatsApp (Meta la exige; nunca viene marcada por defecto). */
export default function CasillaWhatsapp({ marcada, onCambio, paraAdmin, disabled }: Props) {
  return (
    <label className="flex items-start gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        checked={marcada}
        disabled={disabled}
        onChange={(evento) => onCambio(evento.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0"
      />
      <span>
        {paraAdmin
          ? 'El huésped autorizó recibir avisos por WhatsApp (márcalo solo si lo confirmó, por ejemplo por escrito).'
          : 'Autorizo a Sol Estudio HAB a enviarme por WhatsApp recordatorios de pago y avisos de convivencia. Puedo retirar esta autorización cuando quiera en Mi perfil.'}
      </span>
    </label>
  )
}
