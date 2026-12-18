export type Rol = 'doctor' | 'asistente'
export type EstadoCita = 'por_confirmar' | 'confirmada' | 'atendida' | 'cancelada' | 'no_asistio'
export type EstadoPaso = 'pendiente' | 'en_curso' | 'hecho'
export type EstadoHallazgo = 'por_tratar' | 'realizado'
export type Cara = 'vestibular' | 'lingual' | 'mesial' | 'distal' | 'oclusal'
export type TipoHallazgo = 'caries' | 'restauracion' | 'ausente' | 'extraccion' | 'corona' | 'endodoncia' | 'sellante'

export interface Horario {
  dias: number[] // 1 = lunes … 7 = domingo (ISO)
  bloques: [string, string][]
  slot: number
}

export interface Consultorio {
  id: string
  nombre: string
  ciudad: string
  direccion: string
  whatsapp: string
  horario: Horario
  es_demo: boolean
  slug: string | null
  mapa_query: string
}

export interface ConsultorioPublico {
  nombre: string
  ciudad: string
  direccion: string
  whatsapp: string
  horario: Horario
  mapa_query: string
  libres: string[]
}

export interface Perfil {
  id: string
  consultorio_id: string
  nombre: string
  rol: Rol
  email: string
  debe_cambiar_clave: boolean
}

export interface Paciente {
  id: string
  consultorio_id: string
  nombres: string
  apellidos: string
  dni: string
  celular: string
  fecha_nacimiento: string | null
  alergias: string[]
  antecedentes: string[]
  ultimo_control: string | null
  recall_contactado_at: string | null
  codigo_acceso: string
  consentimiento_datos: boolean
  consentimiento_at: string | null
  created_at: string
  email: string
  bloqueado: boolean
  bloqueado_motivo: string
  bloqueado_at: string | null
}

export type PacienteNuevo = Pick<Paciente, 'nombres' | 'apellidos' | 'dni' | 'celular' | 'alergias' | 'antecedentes' | 'email'> & {
  fecha_nacimiento?: string | null
  consentimiento_datos: boolean
}

export interface Cita {
  id: string
  consultorio_id: string
  paciente_id: string
  inicio: string
  duracion_min: 30 | 45 | 60
  motivo: string
  estado: EstadoCita
  nota: string
  token: string
  recordatorio_at: string | null
  origen: 'consultorio' | 'paciente'
  cancelada_por: 'consultorio' | 'paciente' | null
  respuesta: 'asistire' | 'no_ire' | null
  respuesta_at: string | null
  respuesta_via: string
  paciente?: Pick<Paciente, 'id' | 'nombres' | 'apellidos' | 'celular' | 'alergias' | 'antecedentes' | 'dni'> & { codigo_acceso?: string }
}

export interface Hallazgo {
  id: string
  paciente_id: string
  pieza: number
  cara: Cara | null
  tipo: TipoHallazgo
  estado: EstadoHallazgo
}

export interface Evolucion {
  id: string
  paciente_id: string
  fecha: string
  procedimiento: string
  piezas: number[]
  nota: string
}

export interface PlanPaso {
  id: string
  plan_id: string
  orden: number
  procedimiento: string
  piezas: number[]
  sesion_estimada: number
  estado: EstadoPaso
}

export interface Plan {
  id: string
  paciente_id: string
  titulo: string
  plan_pasos: PlanPaso[]
}

export interface EnEspera {
  id: string
  paciente_id: string
  motivo: string
  preferencia: string
  avisado_at: string | null
  created_at: string
  paciente?: Pick<Paciente, 'id' | 'nombres' | 'apellidos' | 'celular'>
}

export interface Recordatorio {
  id: string
  cita_id: string
  tipo: '24h' | 'manana' | 'manual'
  canal: 'correo' | 'push' | 'whatsapp'
  estado: 'enviado' | 'error' | 'omitido'
  detalle: string
  created_at: string
}

export interface CitaPaciente {
  id: string
  inicio: string
  duracion_min: number
  motivo: string
  estado: EstadoCita
  respuesta: 'asistire' | 'no_ire' | null
  origen: 'consultorio' | 'paciente'
}

export interface ResumenPaciente {
  paciente: { nombres: string; apellidos: string; dni: string; celular: string; email: string; bloqueado: boolean; alergias: string[]; antecedentes: string[] }
  consultorio: { nombre: string; direccion: string; ciudad: string; whatsapp: string; horario: Horario }
  citas: CitaPaciente[]
  hallazgos: Pick<Hallazgo, 'pieza' | 'cara' | 'tipo' | 'estado'>[]
  pasos: { plan: string; procedimiento: string; piezas: number[]; estado: EstadoPaso }[]
  cancelaciones_mes: number
}

export interface RespuestaCita {
  nombre: string
  inicio: string
  motivo: string
  estado: EstadoCita
  consultorio: string
  direccion: string
  ciudad: string
  usado: boolean
  accion: 'asistire' | 'no_ire' | null
  vencido: boolean
}

export const MOTIVOS = ['Evaluación', 'Limpieza', 'Curación/resina', 'Endodoncia', 'Extracción', 'Control', 'Ortodoncia', 'Urgencia'] as const

// ------------------------------------------------ Evaluación con usuarios ----
export type Completo = 'si' | 'dificultad' | 'no'
/** Una respuesta anónima de /evaluacion (sin nombre, correo ni id de usuario). */
export interface EvaluacionNueva {
  consentimiento: true
  edad_rango: '18-24' | '25-34' | '35-44' | '45-59' | '60+'
  perfil: 'estudiante' | 'paciente' | 'salud' | 'otro'
  uso_celular: 'varias_horas' | 'diario' | 'semanal' | 'casi_nunca'
  t1_completo: Completo; t1_seq: number
  t2_completo: Completo; t2_seq: number
  t3_completo: Completo; t3_seq: number
  t4_completo: Completo; t4_seq: number
  sus: number[]
  ueq: number[]
  gusto: string
  confusion: string
  mejora: string
  dispositivo: 'movil' | 'escritorio'
  duracion_seg: number | null
}
