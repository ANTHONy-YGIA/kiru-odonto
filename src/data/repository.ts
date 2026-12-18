// Única puerta de acceso a datos de KiruOdonto (Supabase).
// Las pantallas nunca importan el cliente de Supabase directamente.
import type { RealtimeChannel, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type {
  Cita, Consultorio, EvaluacionNueva, ConsultorioPublico, EnEspera, EstadoCita, EstadoPaso, Evolucion, Hallazgo, Paciente, PacienteNuevo,
  Perfil, Plan, PlanPaso, Recordatorio, RespuestaCita, ResumenPaciente,
} from '../types'

export class ErrorAmigable extends Error {}

function humanizar(error: { code?: string; message?: string } | null): never {
  const code = error?.code
  const msg = error?.message ?? ''
  if (code === '23P01') throw new ErrorAmigable('Ese horario ya está ocupado. Elige otro horario libre.')
  if (code === '23505' && msg.includes('dni')) throw new ErrorAmigable('Ya existe un paciente con ese DNI en el consultorio.')
  if (code === '23514') throw new ErrorAmigable('Revisa los datos: el DNI tiene 8 dígitos y el celular 9, empezando en 9.')
  if (code === 'P0001') throw new ErrorAmigable(msg)
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError'))
    throw new ErrorAmigable('No hay conexión con el servidor. Revisa tu internet e inténtalo otra vez.')
  if (msg.includes('Invalid login credentials')) throw new ErrorAmigable('El correo o la contraseña no coinciden.')
  if (msg.includes('Anonymous sign-ins are disabled'))
    throw new ErrorAmigable('La demo no está habilitada en el servidor todavía. Inténtalo en unos minutos.')
  if (msg.includes('Email not confirmed')) throw new ErrorAmigable('Confirma tu correo con el enlace que te enviamos y vuelve a entrar.')
  throw new ErrorAmigable(msg || 'Algo no salió bien. Inténtalo otra vez.')
}

function ok<T>(res: { data: T | null; error: { code?: string; message?: string } | null }): T {
  if (res.error) humanizar(res.error)
  return res.data as T
}

// ---------------------------------------------------------------- Sesión ----
export async function obtenerSesion(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession()
  return data.session
}

export function escucharSesion(cb: (s: Session | null) => void) {
  const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s))
  return () => data.subscription.unsubscribe()
}

export async function iniciarDemo(): Promise<void> {
  let actual = await obtenerSesion()
  // La demo nunca se mezcla con una cuenta real: si hay una sesión del personal, se cierra primero.
  if (actual && !actual.user.is_anonymous) {
    await supabase.auth.signOut()
    actual = null
  }
  if (!actual) {
    const r = await supabase.auth.signInAnonymously()
    if (r.error) humanizar(r.error)
  }
  ok(await supabase.rpc('crear_consultorio_demo'))
}

export async function iniciarSesion(email: string, password: string) {
  const r = await supabase.auth.signInWithPassword({ email, password })
  if (r.error) humanizar(r.error)
}

export async function cambiarClave(nueva: string) {
  const r = await supabase.auth.updateUser({ password: nueva })
  if (r.error) {
    if (r.error.message.includes('different from the old')) throw new ErrorAmigable('La nueva contraseña debe ser distinta de la temporal.')
    if (r.error.message.toLowerCase().includes('weak') || r.error.message.includes('at least')) throw new ErrorAmigable('Usa al menos 8 caracteres, con letras y números.')
    humanizar(r.error)
  }
  ok(await supabase.rpc('clave_cambiada'))
}

// ---------------------------------------------------------------- Equipo ----
export async function listarEquipo(): Promise<Perfil[]> {
  return ok(await supabase.from('perfiles').select('*').order('rol').order('nombre')) as Perfil[]
}

export async function invitarAsistente(email: string, nombre: string): Promise<{ email: string; temporal: string }> {
  const r = await supabase.functions.invoke('invitar-asistente', { body: { email, nombre } })
  if (r.error) {
    let msg = 'No se pudo crear la cuenta. Inténtalo otra vez.'
    const ctx = (r.error as { context?: Response }).context
    if (ctx && typeof ctx.json === 'function') {
      try { msg = ((await ctx.json()) as { error?: string }).error ?? msg } catch { /* respuesta sin JSON */ }
    }
    throw new ErrorAmigable(msg)
  }
  return r.data as { email: string; temporal: string }
}

export async function quitarAsistente(id: string) {
  ok(await supabase.rpc('quitar_asistente', { p_id: id }))
}

// ------------------------------------------------------ Página pública ----
export async function consultorioPublico(slug: string): Promise<ConsultorioPublico | null> {
  return ok(await supabase.rpc('consultorio_publico', { p_slug: slug })) as ConsultorioPublico | null
}

export async function cerrarSesion() {
  await supabase.auth.signOut()
}

export async function obtenerPerfil(): Promise<{ perfil: Perfil; consultorio: Consultorio } | null> {
  const s = await obtenerSesion()
  if (!s) return null
  const perfil = ok(await supabase.from('perfiles').select('*').eq('id', s.user.id).maybeSingle()) as Perfil | null
  if (!perfil) return null
  const consultorio = ok(await supabase.from('consultorios').select('*').eq('id', perfil.consultorio_id).single()) as Consultorio
  return { perfil, consultorio }
}

export async function actualizarConsultorio(id: string, cambios: Partial<Omit<Consultorio, 'id' | 'es_demo'>>) {
  ok(await supabase.from('consultorios').update(cambios).eq('id', id))
}

export async function restablecerDemo() {
  ok(await supabase.rpc('restablecer_demo'))
}

// ------------------------------------------------------------- Pacientes ----
export async function listarPacientes(): Promise<Paciente[]> {
  return ok(await supabase.from('pacientes').select('*').order('apellidos')) as Paciente[]
}

export async function obtenerPaciente(id: string): Promise<Paciente | null> {
  return ok(await supabase.from('pacientes').select('*').eq('id', id).maybeSingle()) as Paciente | null
}

export async function crearPaciente(consultorioId: string, p: PacienteNuevo): Promise<Paciente> {
  if (!p.consentimiento_datos) throw new ErrorAmigable('Falta el consentimiento del paciente para tratar sus datos (Ley 29733).')
  return ok(await supabase.from('pacientes').insert({
    ...p, consultorio_id: consultorioId, consentimiento_at: new Date().toISOString(),
  }).select('*').single()) as Paciente
}

export async function actualizarPaciente(id: string, cambios: Partial<Paciente>) {
  ok(await supabase.from('pacientes').update(cambios).eq('id', id))
}

// ----------------------------------------------------------------- Citas ----
const CITA_SELECT = '*, paciente:pacientes(id, nombres, apellidos, celular, alergias, antecedentes, dni, codigo_acceso)'

export async function listarCitas(desde: Date, hasta: Date): Promise<Cita[]> {
  return ok(await supabase.from('citas').select(CITA_SELECT)
    .gte('inicio', desde.toISOString()).lt('inicio', hasta.toISOString()).order('inicio')) as Cita[]
}

export async function citasDePaciente(pacienteId: string): Promise<Cita[]> {
  return ok(await supabase.from('citas').select(CITA_SELECT).eq('paciente_id', pacienteId).order('inicio', { ascending: false })) as Cita[]
}

export async function crearCita(c: {
  consultorio_id: string; paciente_id: string; inicio: string; duracion_min: number; motivo: string
}): Promise<Cita> {
  return ok(await supabase.from('citas').insert(c).select(CITA_SELECT).single()) as Cita
}

export async function cambiarEstadoCita(id: string, estado: EstadoCita) {
  ok(await supabase.from('citas').update({ estado }).eq('id', id))
}

export async function marcarRecordatorio(id: string) {
  ok(await supabase.from('citas').update({ recordatorio_at: new Date().toISOString() }).eq('id', id))
}

export function suscribirCitas(onCambio: () => void): () => void {
  const canal: RealtimeChannel = supabase
    .channel('citas-' + Math.random().toString(36).slice(2))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'citas' }, () => onCambio())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'recordatorios' }, () => onCambio())
    .subscribe()
  return () => { void supabase.removeChannel(canal) }
}

// ----------------------------------------------------------- Odontograma ----
export async function listarHallazgos(pacienteId: string): Promise<Hallazgo[]> {
  return ok(await supabase.from('odontograma_hallazgos').select('*').eq('paciente_id', pacienteId).order('created_at')) as Hallazgo[]
}

export async function agregarHallazgo(consultorioId: string, h: Omit<Hallazgo, 'id'>): Promise<Hallazgo> {
  return ok(await supabase.from('odontograma_hallazgos').insert({ ...h, consultorio_id: consultorioId }).select('*').single()) as Hallazgo
}

export async function eliminarHallazgo(id: string) {
  ok(await supabase.from('odontograma_hallazgos').delete().eq('id', id))
}

// ------------------------------------------------------------- Evolución ----
export async function listarEvoluciones(pacienteId: string): Promise<Evolucion[]> {
  return ok(await supabase.from('evoluciones').select('*').eq('paciente_id', pacienteId)
    .order('fecha', { ascending: false }).order('created_at', { ascending: false })) as Evolucion[]
}

export async function agregarEvolucion(consultorioId: string, e: Omit<Evolucion, 'id'>) {
  ok(await supabase.from('evoluciones').insert({ ...e, consultorio_id: consultorioId }))
}

// ----------------------------------------------------------------- Planes ----
export async function listarPlanes(pacienteId: string): Promise<Plan[]> {
  const planes = ok(await supabase.from('planes_tratamiento').select('*, plan_pasos(*)')
    .eq('paciente_id', pacienteId).order('created_at')) as Plan[]
  planes.forEach((p) => p.plan_pasos.sort((a, b) => a.orden - b.orden))
  return planes
}

export async function crearPlan(consultorioId: string, pacienteId: string, titulo: string) {
  ok(await supabase.from('planes_tratamiento').insert({ consultorio_id: consultorioId, paciente_id: pacienteId, titulo }))
}

export async function agregarPaso(consultorioId: string, p: Omit<PlanPaso, 'id' | 'estado'>) {
  ok(await supabase.from('plan_pasos').insert({ ...p, consultorio_id: consultorioId }))
}

export async function cambiarEstadoPaso(id: string, estado: EstadoPaso) {
  ok(await supabase.from('plan_pasos').update({ estado }).eq('id', id))
}

// -------------------------------------------------------- Lista de espera ----
export async function listarEspera(): Promise<EnEspera[]> {
  return ok(await supabase.from('lista_espera').select('*, paciente:pacientes(id, nombres, apellidos, celular)')
    .order('created_at')) as EnEspera[]
}

export async function agregarAEspera(consultorioId: string, e: { paciente_id: string; motivo: string; preferencia: string }) {
  ok(await supabase.from('lista_espera').insert({ ...e, consultorio_id: consultorioId }))
}

export async function marcarAvisado(id: string) {
  ok(await supabase.from('lista_espera').update({ avisado_at: new Date().toISOString() }).eq('id', id))
}

export async function quitarDeEspera(id: string) {
  ok(await supabase.from('lista_espera').delete().eq('id', id))
}

// ----------------------------------------------------------------- Recall ----
export async function listarRecall(): Promise<Paciente[]> {
  const limite = new Date()
  limite.setMonth(limite.getMonth() - 6)
  const pacientes = ok(await supabase.from('pacientes').select('*')
    .lt('ultimo_control', limite.toISOString().slice(0, 10)).order('ultimo_control')) as Paciente[]
  if (pacientes.length === 0) return []
  const futuras = ok(await supabase.from('citas').select('paciente_id')
    .in('paciente_id', pacientes.map((p) => p.id)).gte('inicio', new Date().toISOString())
    .neq('estado', 'cancelada')) as { paciente_id: string }[]
  const conCita = new Set(futuras.map((f) => f.paciente_id))
  return pacientes.filter((p) => !conCita.has(p.id))
}

export async function marcarRecallContactado(id: string, contactado: boolean) {
  ok(await supabase.from('pacientes').update({ recall_contactado_at: contactado ? new Date().toISOString() : null }).eq('id', id))
}

// ------------------------------------------------- Cuenta del paciente ----
const RETORNO = () => `${window.location.origin}/?verificado=1`

/** Registro desde la web: SIEMPRE crea una cuenta de paciente (los datos viajan como metadatos y se validan en la base). */
export async function registrarPaciente(d: { nombres: string; apellidos: string; dni: string; celular: string; email: string; password: string }): Promise<{ necesitaVerificar: boolean }> {
  const actual = await obtenerSesion()
  if (actual) await supabase.auth.signOut()
  const r = await supabase.auth.signUp({
    email: d.email, password: d.password,
    options: { emailRedirectTo: RETORNO(), data: { nombres: d.nombres, apellidos: d.apellidos, dni: d.dni, celular: d.celular, consentimiento: true, consultorio: 'bio-salud-oral' } },
  })
  if (r.error) {
    if (r.error.message.toLowerCase().includes('already registered')) throw new ErrorAmigable('Ya existe una cuenta con ese correo. Inicia sesión.')
    const m = r.error.message.toLowerCase()
    if (m.includes('pwned') || m.includes('known') || m.includes('leaked') || m.includes('weak and easy')) throw new ErrorAmigable('Esa contraseña aparece en filtraciones conocidas y no es segura. Elige otra contraseña.')
    if (m.includes('password')) throw new ErrorAmigable('La contraseña debe tener mínimo 8 caracteres, con al menos una letra y un número.')
    humanizar(r.error)
  }
  // Si el correo ya existe, Supabase responde sin error pero sin identidades: se avisa igual.
  if (r.data.user && r.data.user.identities && r.data.user.identities.length === 0) throw new ErrorAmigable('Ya existe una cuenta con ese correo. Inicia sesión.')
  return { necesitaVerificar: !r.data.session }
}

export async function reenviarVerificacion(email: string) {
  const r = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: RETORNO() } })
  if (r.error) humanizar(r.error)
}

/** Al volver del enlace del correo (?code=…): crea la sesión si es el mismo navegador. */
export async function procesarRetornoAuth(): Promise<'sesion' | 'verificado' | null> {
  const u = new URL(window.location.href)
  const code = u.searchParams.get('code')
  const verificado = u.searchParams.get('verificado')
  if (!code && !verificado) return null
  let res: 'sesion' | 'verificado' = 'verificado'
  if (code) {
    const r = await supabase.auth.exchangeCodeForSession(code)
    if (!r.error) res = 'sesion'
  }
  window.history.replaceState(null, '', `${u.origin}/${res === 'sesion' ? '#/portal' : '#/ingresar?verificado=1'}`)
  return res
}

export type TipoCuenta = 'personal' | 'paciente' | 'demo' | null
export async function tipoCuenta(): Promise<{ tipo: TipoCuenta; nombre: string }> {
  const s = await obtenerSesion()
  if (!s) return { tipo: null, nombre: '' }
  if (s.user.is_anonymous) return { tipo: 'demo', nombre: '' }
  const perfil = (await supabase.from('perfiles').select('nombre').eq('id', s.user.id).maybeSingle()).data as { nombre: string } | null
  if (perfil) return { tipo: 'personal', nombre: perfil.nombre }
  return { tipo: 'paciente', nombre: String(s.user.user_metadata?.nombres ?? '').split(' ')[0] }
}

export async function pacienteVincular() {
  ok(await supabase.rpc('paciente_vincular'))
}
export async function pacienteResumen(): Promise<ResumenPaciente | null> {
  return ok(await supabase.rpc('paciente_resumen')) as ResumenPaciente | null
}
export async function pacienteHorarios(fecha: string, excluir?: string): Promise<string[]> {
  return ok(await supabase.rpc('paciente_horarios_libres', { p_fecha: fecha, p_excluir: excluir ?? null })) as string[]
}
export async function pacientePedirCita(inicio: string, motivo: string) {
  ok(await supabase.rpc('paciente_pedir_cita', { p_inicio: inicio, p_motivo: motivo }))
}
export async function pacienteConfirmar(id: string) {
  ok(await supabase.rpc('paciente_confirmar', { p_cita: id }))
}
export async function pacienteCancelar(id: string) {
  ok(await supabase.rpc('paciente_cancelar', { p_cita: id }))
}
export async function pacienteReprogramar(id: string, inicio: string) {
  ok(await supabase.rpc('paciente_reprogramar', { p_cita: id, p_inicio: inicio }))
}
export async function guardarSuscripcionPush(sub: PushSubscriptionJSON) {
  ok(await supabase.rpc('guardar_suscripcion_push', { p_endpoint: sub.endpoint, p_p256dh: sub.keys?.p256dh, p_auth: sub.keys?.auth }))
}

// ------------------------------------- Respuesta por correo / notificación ----
export async function respuestaCita(token: string): Promise<RespuestaCita | null> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null
  return ok(await supabase.rpc('respuesta_cita', { p_token: token })) as RespuestaCita | null
}
export async function responderCita(token: string, accion: 'asistire' | 'no_ire') {
  ok(await supabase.rpc('responder_cita', { p_token: token, p_accion: accion }))
}

// --------------------------------------------- Recordatorios (personal) ----
export async function recordatoriosDe(citaIds: string[]): Promise<Recordatorio[]> {
  if (citaIds.length === 0) return []
  return ok(await supabase.from('recordatorios').select('*').in('cita_id', citaIds).order('created_at')) as Recordatorio[]
}
export async function tokenRespuestaManual(citaId: string): Promise<string> {
  return ok(await supabase.rpc('token_respuesta_manual', { p_cita: citaId })) as string
}
export async function pacienteTieneCuenta(pacienteId: string): Promise<boolean> {
  const r = ok(await supabase.from('cuentas_paciente').select('paciente_id').eq('paciente_id', pacienteId).maybeSingle())
  return !!r
}

export async function pacientesEnTratamiento(): Promise<Set<string>> {
  const planes = ok(await supabase.from('planes_tratamiento').select('paciente_id, plan_pasos(estado)')) as
    { paciente_id: string; plan_pasos: { estado: EstadoPaso }[] }[]
  return new Set(planes.filter((p) => p.plan_pasos.some((s) => s.estado !== 'hecho')).map((p) => p.paciente_id))
}

// ------------------------------------------------ Evaluación con usuarios ----
/** Guarda una respuesta anónima. La tabla solo admite INSERT (nadie la lee salvo el doctor), por eso no se pide `select`. */
export async function enviarEvaluacion(r: EvaluacionNueva): Promise<void> {
  const { error } = await supabase.from('evaluaciones').insert(r)
  if (!error) return
  const msg = error.message ?? ''
  if (error.code === 'P0001') throw new ErrorAmigable(msg)
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError'))
    throw new ErrorAmigable('No hay conexión. Tus respuestas siguen guardadas en este equipo: revisa tu internet y vuelve a tocar "Enviar".')
  throw new ErrorAmigable('No pudimos guardar tus respuestas. Siguen guardadas en este equipo: inténtalo otra vez en un momento.')
}
