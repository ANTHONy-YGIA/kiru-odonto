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
}

export type PacienteNuevo = Pick<Paciente, 'nombres' | 'apellidos' | 'dni' | 'celular' | 'alergias' | 'antecedentes'> & {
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

export interface PortalDatos {
  cita: { inicio: string; duracion_min: number; motivo: string; estado: EstadoCita }
  paciente: { nombres: string }
  consultorio: { nombre: string; direccion: string; ciudad: string; whatsapp: string }
  pasos: { procedimiento: string; piezas: number[]; estado: EstadoPaso }[]
}

export const MOTIVOS = ['Evaluación', 'Limpieza', 'Curación/resina', 'Endodoncia', 'Extracción', 'Control', 'Ortodoncia', 'Urgencia'] as const
