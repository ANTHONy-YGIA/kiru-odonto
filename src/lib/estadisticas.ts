import { addDays, format, isSameDay, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Cita, Horario } from '../types'
import { slotsDelDia } from './fechas'

const atiende = (d: Date, h: Horario) => h.dias.includes(((d.getDay() + 6) % 7) + 1)

/** Días hábiles entre desde (incluido) y hasta (excluido). */
export function diasHabiles(desde: Date, hasta: Date, h: Horario) {
  const res: Date[] = []
  for (let d = startOfDay(desde); d < hasta; d = addDays(d, 1)) if (atiende(d, h)) res.push(d)
  return res
}

export function citasPorDia(citas: Cita[], dias: Date[], corto = true) {
  const ahora = Date.now()
  return dias.map((d) => {
    const del = citas.filter((c) => isSameDay(new Date(c.inicio), d))
    return {
      dia: format(d, corto ? 'EEEEE d' : 'd MMM', { locale: es }).replace('.', ''),
      atendidas: del.filter((c) => c.estado === 'atendida').length,
      inasistencias: del.filter((c) => c.estado === 'no_asistio').length,
      pendientes: del.filter((c) => (c.estado === 'confirmada' || c.estado === 'por_confirmar') && new Date(c.inicio).getTime() > ahora - 3600000).length,
    }
  })
}

export function asistencia(citas: Cita[]) {
  return {
    asistieron: citas.filter((c) => c.estado === 'atendida').length,
    faltaron: citas.filter((c) => c.estado === 'no_asistio').length,
    cancelaron: citas.filter((c) => c.estado === 'cancelada').length,
  }
}

/** % de bloques de atención ocupados por citas activas. */
export function ocupacionDia(d: Date, h: Horario, citas: Cita[]) {
  const s = slotsDelDia(d, h, citas)
  const dentro = s.filter((x) => x.estado !== 'fuera' || x.cita).length
  const ocupados = s.filter((x) => x.estado === 'ocupado').length
  return dentro ? Math.round((ocupados / dentro) * 100) : 0
}

export function ocupacion(citas: Cita[], dias: Date[], h: Horario) {
  return dias.map((d) => ({ dia: format(d, 'd MMM', { locale: es }).replace('.', ''), ocupacion: ocupacionDia(d, h, citas) }))
}

export function motivosFrecuentes(citas: Cita[]) {
  const m = new Map<string, number>()
  for (const c of citas) if (c.estado !== 'cancelada') m.set(c.motivo, (m.get(c.motivo) ?? 0) + 1)
  return [...m.entries()].map(([motivo, n]) => ({ motivo, n })).sort((a, b) => b.n - a.n)
}
