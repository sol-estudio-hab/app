import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Campo from '../components/Campo'
import TextosAceptacion from '../components/TextosAceptacion'
import { useAuth } from '../context/AuthContext'
import { validarConsentimientos } from '../lib/consentimientos'
import { HABITACIONES } from '../lib/habitaciones'
import { getSupabase } from '../lib/supabase'

export default function Registro() {
  const { registrarse } = useAuth()

  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmarContrasena, setConfirmarContrasena] = useState('')
  const [nombres, setNombres] = useState('')
  const [numeroHabitacion, setNumeroHabitacion] = useState('')
  const [habitacionesDisponibles, setHabitacionesDisponibles] = useState<string[]>([])
  const [cargandoHabitaciones, setCargandoHabitaciones] = useState(true)
  const [fechaIngreso, setFechaIngreso] = useState('')
  const [mesesAcuerdo, setMesesAcuerdo] = useState('')
  const [numeroWhatsapp, setNumeroWhatsapp] = useState('')
  const [aceptaNotificaciones, setAceptaNotificaciones] = useState(false)
  const [aceptaPoliticas, setAceptaPoliticas] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false)

  useEffect(() => {
    getSupabase()
      .rpc('habitaciones_ocupadas')
      .then(({ data, error }) => {
        const ocupadas = new Set(error ? [] : ((data as string[] | null) ?? []))
        setHabitacionesDisponibles(HABITACIONES.filter((h) => !ocupadas.has(h)))
        setCargandoHabitaciones(false)
      })
  }, [])

  function validar(): string | null {
    if (
      !correo ||
      !contrasena ||
      !nombres ||
      !numeroHabitacion ||
      !fechaIngreso ||
      !mesesAcuerdo ||
      !numeroWhatsapp
    ) {
      return 'Todos los campos son obligatorios.'
    }
    if (contrasena.length < 8) return 'La contraseña debe tener al menos 8 caracteres.'
    if (contrasena !== confirmarContrasena) return 'Las contraseñas no coinciden.'
    const meses = Number(mesesAcuerdo)
    if (!Number.isInteger(meses) || meses <= 0) {
      return 'El número de meses del acuerdo debe ser un entero mayor a 0.'
    }
    return validarConsentimientos({ notificaciones: aceptaNotificaciones, politicas: aceptaPoliticas })
  }

  function revisarDatos(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    const mensajeValidacion = validar()
    if (mensajeValidacion) {
      setError(mensajeValidacion)
      return
    }
    setMostrarConfirmacion(true)
  }

  async function confirmarYCrearCuenta() {
    setEnviando(true)
    const { error: errorRegistro } = await registrarse(correo, contrasena, {
      nombres,
      numeroHabitacion,
      fechaIngreso,
      mesesAcuerdo: Number(mesesAcuerdo),
      numeroWhatsapp: numeroWhatsapp.trim(),
      aceptaNotificaciones,
      aceptaPoliticas,
    })
    setEnviando(false)
    if (errorRegistro) {
      setMostrarConfirmacion(false)
      setError(errorRegistro)
      return
    }
    setEnviado(true)
  }

  if (enviado) {
    return (
      <section className="mx-auto max-w-md text-center">
        <h1 className="text-xl font-bold text-marca-900">Revisa tu correo</h1>
        <p className="mt-3 text-slate-600">
          Te enviamos un correo a <strong>{correo}</strong> para confirmar tu cuenta.
          Una vez confirmada, podrás iniciar sesión.
        </p>
        <Link to="/ingresar" className="mt-6 inline-block text-marca-700 underline">
          Ir a iniciar sesión
        </Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-xl font-bold text-marca-900">Crear cuenta</h1>
      <p className="mt-1 text-sm text-slate-600">
        Completa tus datos según el acuerdo de arriendo firmado.
      </p>

      <form onSubmit={revisarDatos} className="mt-6 flex flex-col gap-4">
        <Campo
          etiqueta="Correo electrónico"
          tipo="email"
          valor={correo}
          onCambio={setCorreo}
          autoComplete="email"
        />
        <Campo
          etiqueta="Contraseña"
          tipo="password"
          valor={contrasena}
          onCambio={setContrasena}
          autoComplete="new-password"
        />
        <Campo
          etiqueta="Confirmar contraseña"
          tipo="password"
          valor={confirmarContrasena}
          onCambio={setConfirmarContrasena}
          autoComplete="new-password"
        />
        <Campo etiqueta="Nombres" tipo="text" valor={nombres} onCambio={setNombres} />
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Número de habitación
          <select
            required
            value={numeroHabitacion}
            onChange={(e) => setNumeroHabitacion(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 font-normal text-slate-900 focus:border-marca-600 focus:outline-none focus:ring-1 focus:ring-marca-600"
          >
            <option value="">
              {cargandoHabitaciones ? 'Cargando habitaciones…' : 'Selecciona una habitación'}
            </option>
            {habitacionesDisponibles.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
          {!cargandoHabitaciones && habitacionesDisponibles.length === 0 && (
            <span className="text-xs text-red-600">
              No hay habitaciones disponibles en este momento. Contacta al administrador.
            </span>
          )}
        </label>
        <Campo
          etiqueta="Fecha de ingreso (igual a la del acuerdo firmado)"
          tipo="date"
          valor={fechaIngreso}
          onCambio={setFechaIngreso}
        />
        <Campo
          etiqueta="Número de meses del acuerdo"
          tipo="number"
          valor={mesesAcuerdo}
          onCambio={setMesesAcuerdo}
          min={1}
        />
        <Campo
          etiqueta="Número de WhatsApp"
          tipo="tel"
          valor={numeroWhatsapp}
          onCambio={setNumeroWhatsapp}
        />
        <TextosAceptacion
          notificaciones={aceptaNotificaciones}
          politicas={aceptaPoliticas}
          onNotificaciones={setAceptaNotificaciones}
          onPoliticas={setAceptaPoliticas}
        />

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="rounded-lg bg-marca-700 px-4 py-3 font-semibold text-white shadow hover:bg-marca-800 disabled:opacity-60"
        >
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        ¿Ya tienes cuenta?{' '}
        <Link to="/ingresar" className="text-marca-700 underline">
          Inicia sesión
        </Link>
      </p>

      {mostrarConfirmacion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-marca-900">Confirma tus datos</h2>
            <p className="mt-1 text-sm text-slate-600">
              Verifica que la siguiente información sea correcta antes de crear tu cuenta. Una
              vez confirmada, la habitación, la fecha de ingreso y el número de meses solo podrán
              cambiarse contactando al administrador.
            </p>

            <dl className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200">
              <FilaConfirmacion etiqueta="Correo" valor={correo} />
              <FilaConfirmacion etiqueta="Nombres" valor={nombres} />
              <FilaConfirmacion etiqueta="Habitación" valor={numeroHabitacion} />
              <FilaConfirmacion
                etiqueta="Fecha de ingreso"
                valor={new Date(`${fechaIngreso}T00:00:00`).toLocaleDateString('es')}
              />
              <FilaConfirmacion etiqueta="Meses del acuerdo" valor={mesesAcuerdo} />
              {numeroWhatsapp.trim() && (
                <FilaConfirmacion etiqueta="WhatsApp" valor={numeroWhatsapp.trim()} />
              )}
              <FilaConfirmacion etiqueta="Notificaciones por correo y WhatsApp" valor="Autorizadas" />
              <FilaConfirmacion etiqueta="Políticas, reglas y datos personales" valor="Aceptados" />
            </dl>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={confirmarYCrearCuenta}
                disabled={enviando}
                className="flex-1 rounded-lg bg-marca-700 px-4 py-2.5 font-semibold text-white hover:bg-marca-800 disabled:opacity-60"
              >
                {enviando ? 'Creando cuenta…' : 'Confirmar y crear cuenta'}
              </button>
              <button
                type="button"
                onClick={() => setMostrarConfirmacion(false)}
                disabled={enviando}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Volver a editar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function FilaConfirmacion({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex justify-between gap-4 px-3 py-2 text-sm">
      <dt className="text-slate-500">{etiqueta}</dt>
      <dd className="text-right font-medium text-slate-900">{valor}</dd>
    </div>
  )
}
