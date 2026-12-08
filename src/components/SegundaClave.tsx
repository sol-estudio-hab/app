import type { SupabaseClient } from '@supabase/supabase-js'
import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { estadoSegundaClave, MINUTOS_ABIERTO, traducirErrorCodigo, type EstadoSegundaClave } from '../lib/segundaClave'
import { getSupabase } from '../lib/supabase'
import FormularioCodigo from './FormularioCodigo'

const NOMBRE_FACTOR = 'Sol Estudio Hab'

type Mfa = SupabaseClient['auth']['mfa']

type Estado = EstadoSegundaClave & { factorId?: string }

interface Registro {
  factorId: string
  qr: string
  clave: string
  enlace: string
}

/**
 * Muestra su contenido solo si se escribió el código del autenticador hace menos de una hora.
 * Al vencer, quita el contenido de la pantalla y vuelve a pedirlo.
 */
export default function SegundaClave({ children, mfa = getSupabase().auth.mfa }: { children: ReactNode; mfa?: Mfa }) {
  const [estado, setEstado] = useState<Estado | null>(null)
  const [registro, setRegistro] = useState<Registro | null>(null)
  const [error, setError] = useState<string | null>(null)

  const revisar = useCallback(async () => {
    const factores = await mfa.listFactors()
    const nivel = await mfa.getAuthenticatorAssuranceLevel()
    const fallo = factores.error ?? nivel.error
    if (fallo || !factores.data || !nivel.data) {
      setError(fallo?.message ?? 'No se pudo comprobar la segunda clave.')
      return
    }
    const factor = factores.data.totp.find((f) => f.status === 'verified')
    setError(null)
    setEstado({
      ...estadoSegundaClave({
        tieneFactor: Boolean(factor),
        nivel: nivel.data.currentLevel,
        metodos: nivel.data.currentAuthenticationMethods,
        ahora: Date.now(),
      }),
      factorId: factor?.id,
    })
  }, [mfa])

  useEffect(() => {
    void revisar()
  }, [revisar])

  // Se revisa por reloj (y al volver a la pestaña) porque el equipo pudo estar suspendido.
  const venceEn = estado?.paso === 'abierto' ? estado.venceEn : null
  useEffect(() => {
    if (venceEn === null) return
    const bloquearSiVencio = () => {
      if (Date.now() >= venceEn) setEstado((actual) => actual && { paso: 'pedir-codigo', factorId: actual.factorId })
    }
    const reloj = setInterval(bloquearSiVencio, 10_000)
    document.addEventListener('visibilitychange', bloquearSiVencio)
    return () => {
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', bloquearSiVencio)
    }
  }, [venceEn])

  async function comenzarRegistro() {
    setError(null)
    // Un intento anterior sin terminar impide crear otro con el mismo nombre.
    const factores = await mfa.listFactors()
    for (const factor of factores.data?.all ?? []) {
      if (factor.status !== 'verified') await mfa.unenroll({ factorId: factor.id })
    }
    const { data, error: fallo } = await mfa.enroll({
      factorType: 'totp',
      friendlyName: NOMBRE_FACTOR,
      issuer: NOMBRE_FACTOR,
    })
    if (fallo || !data) {
      setError(fallo?.message ?? 'No se pudo iniciar el registro.')
      return
    }
    setRegistro({ factorId: data.id, qr: data.totp.qr_code, clave: data.totp.secret, enlace: data.totp.uri })
  }

  async function verificar(factorId: string, codigo: string): Promise<string | null> {
    const { error: fallo } = await mfa.challengeAndVerify({ factorId, code: codigo })
    if (fallo) return traducirErrorCodigo(fallo.message)
    setRegistro(null)
    await revisar()
    return null
  }

  if (estado?.paso === 'abierto') return <>{children}</>

  if (!estado) {
    return error ? (
      <p className="mt-8 text-center text-sm text-red-600">{error}</p>
    ) : (
      <p className="mt-8 text-center text-slate-500">Cargando…</p>
    )
  }

  if (estado.paso === 'pedir-codigo' && estado.factorId) {
    const factorId = estado.factorId
    return (
      <section className="mx-auto max-w-sm">
        <h1 className="text-xl font-bold text-marca-900">Segunda clave</h1>
        <p className="mt-2 text-sm text-slate-600">
          Abre Google Authenticator y escribe el código de «{NOMBRE_FACTOR}». La sesión queda abierta{' '}
          {MINUTOS_ABIERTO} minutos.
        </p>
        <FormularioCodigo boton="Entrar" onEnviar={(codigo) => verificar(factorId, codigo)} />
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="text-xl font-bold text-marca-900">Protege el panel de administrador</h1>

      {!registro ? (
        <>
          <p className="mt-2 text-sm text-slate-600">
            Además de la contraseña, el panel pedirá un código de Google Authenticator. Ten el celular a la mano.
          </p>
          <button
            type="button"
            onClick={() => void comenzarRegistro()}
            className="mt-4 w-full rounded-lg bg-marca-700 px-4 py-3 font-semibold text-white shadow hover:bg-marca-800"
          >
            Registrar mi autenticador
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-600">
            1. En Google Authenticator toca <strong>+</strong> y «Escanear un código QR».
          </p>
          <img src={registro.qr} alt="Código QR para Google Authenticator" className="mx-auto mt-3 h-48 w-48" />
          <a href={registro.enlace} className="mt-2 block text-center text-sm text-marca-700 underline">
            Estoy en el celular: abrir en el autenticador
          </a>
          <p className="mt-3 text-sm text-slate-600">
            2. Guarda esta clave en un lugar seguro (en papel). Sirve para recuperar el acceso si pierdes el
            celular:
          </p>
          <p className="mt-1 break-all rounded-lg bg-slate-100 p-2 text-center font-mono text-sm text-slate-900">
            {registro.clave}
          </p>
          <p className="mt-3 text-sm text-slate-600">3. Escribe el código que aparece:</p>
          <FormularioCodigo boton="Activar" onEnviar={(codigo) => verificar(registro.factorId, codigo)} />
        </>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </section>
  )
}
