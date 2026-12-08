import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Va dentro de RutaPrivada, que ya comprobó la sesión y pidió la segunda clave. */
export default function RutaAdmin() {
  const { esAdmin } = useAuth()

  if (!esAdmin) return <Navigate to="/" replace />
  return <Outlet />
}
