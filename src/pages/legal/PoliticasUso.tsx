import { Link } from 'react-router-dom'
import ContactoResponsable from '../../components/legal/ContactoResponsable'
import PaginaLegal, { Lista, Seccion } from '../../components/legal/PaginaLegal'
import { RESPONSABLE } from '../../lib/legal'

const ENLACE = 'text-marca-700 underline'

export default function PoliticasUso() {
  return (
    <PaginaLegal titulo="Políticas de uso">
      <p>
        Estas políticas explican cómo se usa la plataforma de {RESPONSABLE.marca} para gestionar el arriendo de las
        habitaciones. Al crear tu cuenta y usarla, las aceptas.
      </p>

      <Seccion titulo="1. Qué es la plataforma">
        <p>
          Es una aplicación web para que los residentes consulten su acuerdo, carguen los comprobantes de sus pagos
          mensuales, reciban avisos y firmen documentos, y para que la administración los gestione. La plataforma no
          procesa ni recibe pagos: sirve para registrar y verificar los comprobantes de los pagos que haces por fuera de
          ella.
        </p>
      </Seccion>

      <Seccion titulo="2. Tu cuenta y tus datos">
        <Lista
          items={[
            'Los datos que registras (nombre, habitación, fecha de ingreso, meses del acuerdo, correo y WhatsApp) deben ser ciertos y coincidir con el acuerdo de arrendamiento firmado.',
            'La habitación, la fecha de ingreso y los meses del acuerdo no se pueden cambiar desde la app: si necesitas corregirlos, contacta a la administración.',
            'Eres responsable de tu contraseña y de lo que se haga con tu cuenta. No la compartas; si sospechas un uso indebido, avísanos.',
            'Cada cuenta es personal. No se permite suplantar a otra persona.',
          ]}
        />
      </Seccion>

      <Seccion titulo="3. Pagos y comprobantes">
        <Lista
          items={[
            'Debes cargar el comprobante de cada mes con el pago realizado. Solo sube comprobantes verdaderos y legibles; un comprobante alterado o falso es una falta grave.',
            'Los comprobantes pasan por revisión de la administración. Un pago puede quedar cargado, verificado o rechazado.',
            'El día de pago es el mismo día del mes de tu fecha de ingreso. Si pasan los días sin comprobante, la app te envía recordatorios y avisos de mora por correo, notificación y WhatsApp.',
            'Un comprobante puede mostrar datos bancarios. Sube solo el comprobante, sin otros documentos.',
          ]}
        />
      </Seccion>

      <Seccion titulo="4. Notificaciones">
        <p>
          Al crear tu cuenta autorizas que te enviemos notificaciones sobre tu arriendo (recordatorios y avisos de pago,
          avisos de convivencia, información de tu acuerdo y de tus documentos) por <strong>correo electrónico</strong>
          y por <strong>WhatsApp</strong> al número que registraste. También puedes activar las notificaciones del
          navegador.
        </p>
        <Lista
          items={[
            'Puedes retirar la autorización de WhatsApp cuando quieras en Mi perfil. Los correos relacionados con tu acuerdo y tus pagos son parte del servicio mientras tengas un acuerdo vigente.',
            `El número desde el que enviamos WhatsApp es solo para avisos y no recibe respuestas. Para escribirnos usa el ${RESPONSABLE.telefono} o ${RESPONSABLE.correo}.`,
            'No enviamos publicidad.',
          ]}
        />
      </Seccion>

      <Seccion titulo="5. Firma electrónica de documentos">
        <p>
          Los contratos y acuerdos se firman en línea con un enlace personal. La firma electrónica tiene validez según la
          Ley 527 de 1999. Al firmar guardamos tu firma, la fecha y hora y la dirección IP desde la que firmaste, como
          constancia. No compartas tu enlace: cualquiera que lo tenga podría firmar en tu nombre.
        </p>
      </Seccion>

      <Seccion titulo="6. Uso adecuado">
        <Lista
          items={[
            'No intentes acceder a cuentas o datos de otras personas, ni vulnerar o sobrecargar el sistema.',
            'No subas archivos con virus, contenido ilícito o que no corresponda a un comprobante o documento del arriendo.',
            'Podemos suspender una cuenta ante un uso indebido.',
          ]}
        />
      </Seccion>

      <Seccion titulo="7. Relación con el acuerdo y las reglas de convivencia">
        <p>
          La plataforma complementa el acuerdo de arrendamiento y no lo reemplaza. Se aplican también las{' '}
          <Link to="/reglas" className={ENLACE}>
            reglas de convivencia
          </Link>
          . Si algo de estas políticas contradice el acuerdo firmado, prevalece el acuerdo firmado.
        </p>
      </Seccion>

      <Seccion titulo="8. Tus datos personales">
        <p>
          Tratamos tus datos según la{' '}
          <Link to="/proteccion-de-datos" className={ENLACE}>
            política de protección de datos
          </Link>{' '}
          y usamos el almacenamiento del navegador como se explica en{' '}
          <Link to="/cookies" className={ENLACE}>
            cookies y almacenamiento
          </Link>
          .
        </p>
      </Seccion>

      <Seccion titulo="9. Disponibilidad y responsabilidad">
        <p>
          Procuramos que la plataforma funcione de forma continua, pero puede haber interrupciones por mantenimiento o
          por fallas de los servicios que usamos (internet, correo, WhatsApp, almacenamiento). Si un aviso no llega,
          sigues siendo responsable de tus fechas de pago: consulta tu calendario en la app.
        </p>
      </Seccion>

      <Seccion titulo="10. Propiedad intelectual">
        <p>
          El diseño, la marca y el contenido de la plataforma pertenecen a {RESPONSABLE.marca}. No se pueden copiar ni
          usar con fines comerciales sin autorización.
        </p>
      </Seccion>

      <Seccion titulo="11. Cambios a estas políticas">
        <p>
          Podemos actualizarlas. Cuando un cambio sea importante, te pediremos aceptar de nuevo la próxima vez que
          ingreses. La fecha de la versión vigente está al inicio de esta página.
        </p>
      </Seccion>

      <Seccion titulo="12. Ley aplicable y contacto">
        <p>Estas políticas se rigen por las leyes de la República de Colombia.</p>
        <ContactoResponsable />
      </Seccion>
    </PaginaLegal>
  )
}
