import { addDays, format, isSameDay, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Cita, Horario } from '../types'

// Formato consistente en toda la app: 24 h ("16:30").
export const hora = (d: Date | string) => format(new Date(d), 'HH:mm')
export const fechaLarga = (d: Date | string) => format(new Date(d), "EEEE d 'de' MMMM", { locale: es })
export const fechaCorta = (d: Date | string) => format(new Date(d), "EEE d MMM", { locale: es })
export const fechaISO = (d: Date) => format(d, 'yyyy-MM-dd')
export const capitalizar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Saludo según la hora: días 5–12, tardes 12–19, noches 19–5. */
export function saludo(d = new Date()) {
  const h = d.getHours()
  return h >= 5 && h < 12 ? 'Buenos días' : h >= 12 && h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function diaRelativo(d: Date | string) {
  const f = new Date(d)
  const hoy = new Date()
  if (isSameDay(f, hoy)) return 'hoy'
  if (isSameDay(f, addDays(hoy, 1))) return 'mañana'
  return fechaLarga(f)
}

export function edad(nacimiento: string | null) {
  if (!nacimiento) return null
  const n = new Date(nacimiento + 'T12:00:00')
  const h = new Date()
  let e = h.getFullYear() - n.getFullYear()
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) e--
  return e
}

const aMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export type EstadoSlot = 'libre' | 'ocupado' | 'pasado' | 'fuera'
export interface Slot {
  inicio: Date
  estado: EstadoSlot
  cita?: Cita
}

/** Rejilla del día: cada bloque de `slot` minutos entre la apertura y el cierre. */
export function slotsDelDia(fecha: Date, horario: Horario, citas: Cita[], duracion = horario.slot, excluirId?: string): Slot[] {
  const dia0 = startOfDay(fecha)
  const iso = ((dia0.getDay() + 6) % 7) + 1
  if (!horario.dias.includes(iso) || horario.bloques.length === 0) return []
  const apertura = Math.min(...horario.bloques.map((b) => aMin(b[0])))
  const cierre = Math.max(...horario.bloques.map((b) => aMin(b[1])))
  const activas = citas.filter((c) => c.estado !== 'cancelada' && c.id !== excluirId && isSameDay(new Date(c.inicio), dia0))
  const ahora = Date.now()
  const res: Slot[] = []
  for (let m = apertura; m < cierre; m += horario.slot) {
    const ini = new Date(dia0.getTime() + m * 60000)
    const fin = ini.getTime() + duracion * 60000
    const dentro = horario.bloques.some((b) => m >= aMin(b[0]) && m + duracion <= aMin(b[1]))
    const choque = activas.find((c) => {
      const ci = new Date(c.inicio).getTime()
      return ci < fin && ci + c.duracion_min * 60000 > ini.getTime()
    })
    let estado: EstadoSlot = 'libre'
    if (!horario.bloques.some((b) => m >= aMin(b[0]) && m < aMin(b[1]))) estado = 'fuera'
    else if (choque) estado = 'ocupado'
    else if (!dentro) estado = 'fuera'
    else if (ini.getTime() <= ahora) estado = 'pasado'
    res.push({ inicio: ini, estado, cita: choque })
  }
  return res
}
