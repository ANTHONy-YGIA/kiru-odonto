// Edge Function: el doctor invita a su asistente.
// Crea la cuenta con una contraseña temporal (no depende de un servidor de correo)
// y la vincula al consultorio del doctor con rol "asistente". La asistente debe cambiarla al entrar.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

function claveTemporal() {
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  return 'Bio-' + Array.from(bytes, (b) => letras[b % letras.length]).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // 1. Quién llama: debe ser el doctor de un consultorio real (no una demo anónima).
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: quien, error: errUser } = await admin.auth.getUser(token)
  if (errUser || !quien.user) return json({ error: 'Tu sesión expiró. Vuelve a entrar.' }, 401)
  if (quien.user.is_anonymous) return json({ error: 'En el modo demostración no se pueden crear cuentas reales.' }, 403)
  const { data: perfil } = await admin.from('perfiles').select('consultorio_id, rol').eq('id', quien.user.id).maybeSingle()
  if (!perfil || perfil.rol !== 'doctor') return json({ error: 'Solo el doctor puede invitar asistentes.' }, 403)
  const { data: cons } = await admin.from('consultorios').select('es_demo').eq('id', perfil.consultorio_id).single()
  if (cons?.es_demo) return json({ error: 'En el modo demostración no se pueden crear cuentas reales.' }, 403)

  // 2. Datos de la asistente.
  const { email, nombre } = await req.json().catch(() => ({}))
  if (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Escribe un correo válido.' }, 400)
  if (typeof nombre !== 'string' || nombre.trim().length < 2) return json({ error: 'Escribe el nombre de la asistente.' }, 400)

  // 3. Crear la cuenta y vincularla.
  const temporal = claveTemporal()
  const { data: nuevo, error: errCrear } = await admin.auth.admin.createUser({
    email: email.trim().toLowerCase(), password: temporal, email_confirm: true, user_metadata: { nombre: nombre.trim() },
  })
  if (errCrear || !nuevo.user) {
    const ya = /already|registered|exists/i.test(errCrear?.message ?? '')
    return json({ error: ya ? 'Ya existe una cuenta con ese correo.' : 'No se pudo crear la cuenta. Inténtalo otra vez.' }, ya ? 409 : 500)
  }
  const { error: errPerfil } = await admin.from('perfiles').insert({
    id: nuevo.user.id, consultorio_id: perfil.consultorio_id, nombre: nombre.trim(), rol: 'asistente',
    email: email.trim().toLowerCase(), debe_cambiar_clave: true,
  })
  if (errPerfil) {
    await admin.auth.admin.deleteUser(nuevo.user.id)
    return json({ error: 'No se pudo vincular la cuenta al consultorio.' }, 500)
  }
  return json({ id: nuevo.user.id, email: email.trim().toLowerCase(), temporal })
})
