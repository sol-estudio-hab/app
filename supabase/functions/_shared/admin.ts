// Comprobación de administrador para Edge Functions que se llaman con la sesión del
// admin (verificación de JWT activa). Devuelve el id del admin o una Response de error.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { errorJson } from './firmas.ts'

export async function exigirAdmin(
  req: Request,
  supabase: SupabaseClient,
): Promise<{ userId: string } | Response> {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return errorJson('No autorizado', 401)
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return errorJson('No autorizado', 401)
  const { data: admin } = await supabase.from('admins').select('id').eq('id', data.user.id).maybeSingle()
  if (!admin) return errorJson('Solo un administrador puede hacer esto.', 403)

  // Estas funciones usan la llave de servicio, que se salta las reglas de la base. Por eso
  // se le pregunta a la base con la sesión del usuario: es_admin() exige la segunda clave.
  const comoUsuario = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: permitido, error: errorPermiso } = await comoUsuario.rpc('es_admin')
  if (errorPermiso || permitido !== true) {
    return errorJson('Escribe de nuevo el código del autenticador y vuelve a intentarlo.', 403)
  }
  return { userId: data.user.id }
}
