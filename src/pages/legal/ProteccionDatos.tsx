import { Link } from 'react-router-dom'
import ContactoResponsable from '../../components/legal/ContactoResponsable'
import PaginaLegal, { Lista, Seccion } from '../../components/legal/PaginaLegal'
import { RESPONSABLE } from '../../lib/legal'

const ENLACE = 'text-marca-700 underline'

export default function ProteccionDatos() {
  return (
    <PaginaLegal titulo="Protección de datos personales">
      <p>
        Esta política explica cómo {RESPONSABLE.marca} trata tus datos personales, en cumplimiento de la Ley 1581 de
        2012 y sus normas reglamentarias (Decreto 1377 de 2013, compilado en el Decreto 1074 de 2015) sobre protección de
        datos personales en Colombia.
      </p>

      <Seccion titulo="1. Responsable del tratamiento">
        <ContactoResponsable />
      </Seccion>

      <Seccion titulo="2. Qué datos tratamos">
        <Lista
          items={[
            'Cuenta e identificación: correo electrónico, nombres, número de habitación y número de WhatsApp. La contraseña se guarda de forma protegida y no podemos verla.',
            'Acuerdo de arriendo: fecha de ingreso, meses del acuerdo y datos del depósito.',
            'Pagos: estado de cada mes y los comprobantes que cargas (imagen o PDF), que pueden contener datos bancarios.',
            'Contratos y firmas: el contrato firmado (PDF), la firma que dibujas o subes como imagen, la fecha y hora de la firma, la dirección IP desde la que firmas y los datos de contacto (nombre, correo, teléfono) de los firmantes, incluidos los responsables del residente.',
            'Autorizaciones: la fecha en que aceptas las políticas y autorizas las notificaciones, y la versión aceptada.',
            'Notificaciones: el historial de avisos que te enviamos y, si las activas, el identificador de tu navegador para las notificaciones push.',
            'No solicitamos datos sensibles.',
          ]}
        />
      </Seccion>

      <Seccion titulo="3. Para qué los usamos (finalidades)">
        <Lista
          items={[
            'Crear y administrar tu cuenta y tu acuerdo de arrendamiento.',
            'Registrar y verificar tus pagos y enviarte recordatorios.',
            'Enviarte notificaciones sobre tu arriendo por correo electrónico, WhatsApp y notificaciones del navegador.',
            'Gestionar y conservar los contratos y las firmas electrónicas.',
            'Mantener la seguridad de la plataforma, auditar su uso y prevenir fraudes.',
            'Cumplir obligaciones legales y atender tus solicitudes.',
          ]}
        />
        <p>No vendemos tus datos ni los usamos para publicidad de terceros.</p>
      </Seccion>

      <Seccion titulo="4. Tu autorización">
        <p>
          Al crear tu cuenta nos autorizas de forma previa, expresa e informada para tratar tus datos con estas
          finalidades. Guardamos la fecha y la versión de tu aceptación. Si alguien registra tus datos por ti (por
          ejemplo, la administración al crearte la cuenta), te pediremos aceptar esta política la primera vez que
          ingreses. Puedes revocar la autorización cuando quieras, con las consecuencias que se explican en el numeral 9.
        </p>
      </Seccion>

      <Seccion titulo="5. Con quién compartimos tus datos">
        <p>
          Usamos proveedores que tratan datos en nuestro nombre (encargados), solo para prestar el servicio:
        </p>
        <Lista
          items={[
            'Supabase: base de datos, autenticación, almacenamiento de archivos y funciones del servidor.',
            'Cloudflare: publicación de la aplicación web.',
            'Resend: envío de correos electrónicos.',
            'Meta (WhatsApp Business Platform): envío de avisos por WhatsApp.',
            'Servicios de notificaciones push de tu navegador, si las activas.',
          ]}
        />
        <p>
          Algunos de estos proveedores procesan datos en servidores fuera de Colombia. Al aceptar esta política autorizas
          esa transmisión o transferencia internacional. También podemos entregar datos a autoridades cuando la ley lo
          exija.
        </p>
      </Seccion>

      <Seccion titulo="6. Tus derechos">
        <p>Como titular puedes:</p>
        <Lista
          items={[
            'Conocer, actualizar y rectificar tus datos.',
            'Solicitar prueba de la autorización que diste.',
            'Ser informado del uso que se ha dado a tus datos.',
            'Revocar la autorización y solicitar la supresión de tus datos, cuando no exista un deber legal o contractual de conservarlos.',
            'Acceder de forma gratuita a tus datos.',
            'Presentar quejas ante la Superintendencia de Industria y Comercio (SIC), una vez agotado el trámite de consulta o reclamo ante nosotros.',
          ]}
        />
      </Seccion>

      <Seccion titulo="7. Cómo ejercer tus derechos">
        <p>
          Escríbenos a{' '}
          <a href={`mailto:${RESPONSABLE.correo}`} className={ENLACE}>
            {RESPONSABLE.correo}
          </a>{' '}
          indicando tu nombre, tu habitación, el correo con el que te registraste y lo que solicitas. Respondemos las
          consultas en un máximo de 10 días hábiles y los reclamos en un máximo de 15 días hábiles, prorrogables en los
          términos de la Ley 1581 de 2012. Parte de tus datos puedes corregirlos tú mismo en Mi perfil.
        </p>
      </Seccion>

      <Seccion id="eliminar-datos" titulo="8. Cómo solicitar la eliminación de tus datos">
        <Lista
          items={[
            <>
              Envía un correo a{' '}
              <a href={`mailto:${RESPONSABLE.correo}`} className={ENLACE}>
                {RESPONSABLE.correo}
              </a>{' '}
              con el asunto «Eliminar mis datos», desde el correo de tu cuenta o indicando tu nombre y habitación.
            </>,
            'Confirmaremos tu identidad y eliminaremos tu cuenta y los datos asociados (incluido tu número de WhatsApp) en el plazo de un reclamo, es decir, hasta 15 días hábiles.',
            'Conservaremos solo lo que la ley o el acuerdo de arriendo nos obliguen a guardar, como los contratos firmados y los registros de pago, y solo por el tiempo necesario.',
          ]}
        />
      </Seccion>

      <Seccion titulo="9. Cuánto tiempo guardamos los datos">
        <p>
          Mientras dure tu acuerdo y, después, el tiempo necesario para cumplir obligaciones legales, contractuales o
          contables y para atender posibles reclamaciones. Luego los eliminamos o los dejamos sin posibilidad de
          identificarte. Si revocas la autorización o pides la supresión mientras tienes un acuerdo vigente, no podremos
          seguir prestándote el servicio de la plataforma, y el acuerdo de arriendo se mantiene en los términos
          firmados.
        </p>
      </Seccion>

      <Seccion titulo="10. Seguridad">
        <p>
          La conexión a la plataforma va cifrada (HTTPS), cada cuenta solo ve su propia información, y los comprobantes y
          contratos se guardan en almacenamiento privado al que solo accede el titular y la administración. Aun así,
          ningún sistema es infalible: cuida tu contraseña y tus enlaces de firma.
        </p>
      </Seccion>

      <Seccion titulo="11. Cookies y almacenamiento">
        <p>
          Cómo usamos el almacenamiento de tu navegador está en{' '}
          <Link to="/cookies" className={ENLACE}>
            cookies y almacenamiento
          </Link>
          .
        </p>
      </Seccion>

      <Seccion titulo="12. Cambios a esta política">
        <p>
          Si cambia de forma importante, te lo informaremos y te pediremos aceptar de nuevo. La fecha de la versión
          vigente está al inicio de esta página.
        </p>
      </Seccion>
    </PaginaLegal>
  )
}
