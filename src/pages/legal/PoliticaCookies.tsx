import { Link } from 'react-router-dom'
import PaginaLegal, { Seccion } from '../../components/legal/PaginaLegal'

const CELDA = 'border border-slate-200 px-3 py-2 align-top'

const FILAS: { que: string; para: string; tipo: string }[] = [
  {
    que: 'Sesión de tu cuenta (almacenamiento local del navegador)',
    para: 'Mantener tu sesión iniciada. Se borra al cerrar sesión.',
    tipo: 'Necesaria',
  },
  {
    que: 'Archivos de la aplicación guardados en el navegador (caché de la app instalable)',
    para: 'Que la app cargue rápido y funcione como aplicación instalada.',
    tipo: 'Necesaria',
  },
  {
    que: 'Esta preferencia (haber leído el aviso de almacenamiento)',
    para: 'No volver a mostrarte el aviso.',
    tipo: 'Necesaria',
  },
  {
    que: 'Notificaciones push del navegador',
    para: 'Avisarte de pagos y novedades. Solo si tú las activas y das permiso en el navegador.',
    tipo: 'Opcional, con tu permiso',
  },
  {
    que: 'Última firma del administrador (almacenamiento local)',
    para: 'Comodidad del administrador al firmar contratos. No aplica a los huéspedes.',
    tipo: 'Solo administración',
  },
  {
    que: 'Fuentes de letra de Google (solo en la pantalla de firma de documentos)',
    para: 'Mostrar la tipografía de la marca. Tu navegador le pide las fuentes a Google, que recibe tu dirección IP.',
    tipo: 'De terceros, solo al firmar',
  },
]

export default function PoliticaCookies() {
  return (
    <PaginaLegal titulo="Cookies y almacenamiento">
      <p>
        Esta plataforma <strong>no usa cookies de publicidad, de analítica ni de seguimiento</strong>, y no comparte tu
        navegación con redes publicitarias. Solo usa el almacenamiento de tu navegador que se explica aquí.
      </p>

      <Seccion titulo="Qué guardamos en tu dispositivo">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-100 text-slate-900">
              <tr>
                <th className={CELDA}>Qué</th>
                <th className={CELDA}>Para qué</th>
                <th className={CELDA}>Tipo</th>
              </tr>
            </thead>
            <tbody>
              {FILAS.map((fila) => (
                <tr key={fila.que}>
                  <td className={CELDA}>{fila.que}</td>
                  <td className={CELDA}>{fila.para}</td>
                  <td className={CELDA}>{fila.tipo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <Seccion titulo="¿Hace falta aceptar cookies?">
        <p>
          Todo lo necesario para que la plataforma funcione se guarda sin pedirte una autorización aparte, porque sin eso
          no podrías iniciar sesión. Lo que no es necesario (las notificaciones push) solo se activa si tú lo decides. Por
          eso, el aviso que ves al entrar es informativo y no tiene un botón para rechazar.
        </p>
      </Seccion>

      <Seccion titulo="Cómo borrarlo o controlarlo">
        <p>
          Puedes cerrar sesión desde el menú, borrar los datos del sitio desde la configuración de tu navegador y
          retirar el permiso de notificaciones cuando quieras. Si borras los datos, tendrás que iniciar sesión de nuevo.
        </p>
      </Seccion>

      <p>
        Más información sobre cómo tratamos tus datos en la{' '}
        <Link to="/proteccion-de-datos" className="text-marca-700 underline">
          política de protección de datos
        </Link>
        .
      </p>
    </PaginaLegal>
  )
}
