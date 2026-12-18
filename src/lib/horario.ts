import type { Horario } from '../types'

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const aMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const hora = (hhmm: string) => hhmm.replace(/^0/, '')

/** Agrupa días consecutivos con el mismo horario: [["Lunes a sábado", "9:00 – 13:00 · 15:00 – 19:00"], ["Domingo", "Cerrado"]]. */
export function resumenHorario(h: Horario): [string, string][] {
  const texto = (i: number) => (h.dias.includes(i + 1) ? h.bloques.map(([a, b]) => `${hora(a)} – ${hora(b)}`).join(' · ') : 'Cerrado')
  const grupos: { desde: number; hasta: number; t: string }[] = []
  for (let i = 0; i < 7; i++) {
    const t = texto(i)
    const ult = grupos.at(-1)
    if (ult && ult.t === t && ult.hasta === i - 1) ult.hasta = i
    else grupos.push({ desde: i, hasta: i, t })
  }
  return grupos.map((g) => [
    g.desde === g.hasta ? DIAS[g.desde] : g.hasta === g.desde + 1 ? `${DIAS[g.desde]} y ${DIAS[g.hasta].toLowerCase()}` : `${DIAS[g.desde]} a ${DIAS[g.hasta].toLowerCase()}`,
    g.t,
  ])
}

/** "Abierto ahora · cierra a las 13:00" o "Cerrado · abre el lunes a las 9:00" (hora del dispositivo). */
export function estadoApertura(h: Horario, ahora = new Date()): { abierto: boolean; texto: string } {
  const iso = ((ahora.getDay() + 6) % 7) + 1
  const min = ahora.getHours() * 60 + ahora.getMinutes()
  if (h.dias.includes(iso)) {
    const b = h.bloques.find(([a, z]) => min >= aMin(a) && min < aMin(z))
    if (b) return { abierto: true, texto: `Abierto ahora · cierra a las ${hora(b[1])}` }
    const prox = h.bloques.find(([a]) => aMin(a) > min)
    if (prox) return { abierto: false, texto: `Cerrado ahora · abre hoy a las ${hora(prox[0])}` }
  }
  for (let k = 1; k <= 7; k++) {
    const dia = ((iso - 1 + k) % 7) + 1
    if (h.dias.includes(dia) && h.bloques[0]) {
      const cuando = k === 1 ? 'mañana' : `el ${DIAS[dia - 1].toLowerCase()}`
      return { abierto: false, texto: `Cerrado ahora · abre ${cuando} a las ${hora(h.bloques[0][0])}` }
    }
  }
  return { abierto: false, texto: 'Cerrado' }
}
