import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import SegundaClave from './SegundaClave'

export default function RutaPrivada() {
  const { cargando, sesion, esAdmin } = useAuth()

  if (cargando) return <p className="mt-8 text-center text-slate-500">Cargando…</p>
  if (!sesion) return <Navigate to="/ingresar" replace />
  if (!esAdmin) return <Outlet />
  // El administrador escribe el código apenas inicia sesión, en cada navegador o equipo.
  return (
    <SegundaClave>
      <Outlet />
    </SegundaClave>
  )
}
