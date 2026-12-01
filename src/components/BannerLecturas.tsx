import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { EVENTO_LECTURAS, type EstadoLecturasAcuerdo, cargarEstadoLecturas, fechaLarga } from '../lib/lecturas'
import { getSupabase } from '../lib/supabase'

/** Franja superior que avisa que falta completar la lectura inicial de información. */
export default function BannerLecturas() {
  const { acuerdoActivo } = useAuth()
  const { pathname } = useLocation()
  const [estado, setEstado] = useState<EstadoLecturasAcuerdo | null>(null)

  useEffect(() => {
    if (!acuerdoActivo?.requiere_lecturas) {
      setEstado(null)
      return
    }
    let cancelado = false
    const cargar = () =>
      cargarEstadoLecturas(getSupabase(), acuerdoActivo)
        .then((resultado) => {
          if (!cancelado) setEstado(resultado)
        })
        .catch(() => {
          // Sin conexión o sin las tablas nuevas: no se muestra la franja.
          if (!cancelado) setEstado(null)
        })
    cargar()
    window.addEventListener(EVENTO_LECTURAS, cargar)
    return () => {
      cancelado = true
      window.removeEventListener(EVENTO_LECTURAS, cargar)
    }
  }, [acuerdoActivo, pathname])

  if (!estado || !estado.requiere || estado.faltan === 0 || pathname === '/lecturas') return null

  const vencido = estado.estado === 'vencido'
  return (
    <div
      role="status"
      className={`px-4 py-2 text-center text-sm font-medium ${vencido ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'}`}
    >
      Te falta completar parte de tu proceso de ingreso: leer y confirmar {estado.faltan} de {estado.total}{' '}
      {estado.total === 1 ? 'documento' : 'documentos'}.{' '}
      {vencido ? `El plazo venció el ${fechaLarga(estado.plazo)}.` : `Plazo: hasta el ${fechaLarga(estado.plazo)}.`}{' '}
      <Link to="/lecturas" className="font-semibold underline">
        Completar ahora
      </Link>
    </div>
  )
}
