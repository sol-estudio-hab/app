import { RESPONSABLE } from '../../lib/legal'

/** Datos de contacto del responsable; razón social, NIT y dirección salen solo si están en `RESPONSABLE`. */
export default function ContactoResponsable() {
  return (
    <ul className="list-disc space-y-1 pl-5">
      <li>
        <strong>Responsable:</strong> {RESPONSABLE.razonSocial ?? RESPONSABLE.nombre}
        {RESPONSABLE.nit ? ` (NIT ${RESPONSABLE.nit})` : ''}
      </li>
      {RESPONSABLE.direccion && (
        <li>
          <strong>Dirección:</strong> {RESPONSABLE.direccion}
        </li>
      )}
      <li>
        <strong>Ciudad:</strong> {RESPONSABLE.ciudad}
      </li>
      <li>
        <strong>Correo:</strong>{' '}
        <a href={`mailto:${RESPONSABLE.correo}`} className="text-marca-700 underline">
          {RESPONSABLE.correo}
        </a>
      </li>
      <li>
        <strong>Teléfono / WhatsApp:</strong> {RESPONSABLE.telefono}
      </li>
      <li>
        <strong>Sitio:</strong> {RESPONSABLE.sitio}
      </li>
    </ul>
  )
}
