import { Link } from 'react-router-dom'
import CasillaAceptacion from './CasillaAceptacion'

function Enlace({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} target="_blank" rel="noopener noreferrer" className="text-marca-700 underline">
      {children}
    </Link>
  )
}

interface Props {
  notificaciones: boolean
  politicas: boolean
  onNotificaciones: (marcada: boolean) => void
  onPoliticas: (marcada: boolean) => void
  disabled?: boolean
}

/** Las dos autorizaciones obligatorias, con el mismo texto en el registro y en la aceptación posterior. */
export default function TextosAceptacion({ notificaciones, politicas, onNotificaciones, onPoliticas, disabled }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3">
      <CasillaAceptacion marcada={notificaciones} onCambio={onNotificaciones} disabled={disabled}>
        Autorizo a Sol Estudio HAB a enviarme notificaciones sobre mi arriendo (recordatorios de pago, avisos de
        convivencia y de mi acuerdo) por <strong>correo electrónico</strong> y por <strong>WhatsApp</strong> al número que
        registré. Puedo retirar la autorización de WhatsApp cuando quiera en Mi perfil.
      </CasillaAceptacion>
      <CasillaAceptacion marcada={politicas} onCambio={onPoliticas} disabled={disabled}>
        Leí y acepto las <Enlace to="/politicas">políticas de uso</Enlace> y las{' '}
        <Enlace to="/reglas">reglas de convivencia</Enlace>, y autorizo el tratamiento de mis datos personales según la{' '}
        <Enlace to="/proteccion-de-datos">política de protección de datos</Enlace>.
      </CasillaAceptacion>
    </div>
  )
}
