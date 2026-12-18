import { Lock, Plus } from 'lucide-react'
import { hora, slotsDelDia } from '../lib/fechas'
import type { Cita, Horario } from '../types'
import { abrirNuevaCita } from './AppLayout'
import { EstadoBadge, ESTADOS } from './EstadoCita'
import { AlertaMedica } from './ui'

export function TarjetaCita({ c, onAbrir }: { c: Cita; onAbrir: (c: Cita) => void }) {
  const p = c.paciente
  return (
    <button type="button" onClick={() => onAbrir(c)}
      className={`flex w-full items-start gap-3 rounded-xl border border-l-4 border-stone-200 bg-white p-3 text-left shadow-[var(--shadow-soft)] transition-colors duration-150 hover:border-brand-300 ${ESTADOS[c.estado].borde}`}>
      <div className="min-w-0 flex-1">
        <p className={`font-semibold text-stone-900 ${c.estado === 'cancelada' ? 'text-stone-500 line-through' : ''}`}>
          {p ? `${p.nombres} ${p.apellidos}` : 'Paciente'}
        </p>
        <p className="text-sm text-stone-600">{c.motivo} · {c.duracion_min} min</p>
        {p && (p.alergias.length > 0 || p.antecedentes.length > 0) && c.estado !== 'cancelada' && (
          <div className="mt-1.5"><AlertaMedica alergias={p.alergias} antecedentes={p.antecedentes} compacta /></div>
        )}
      </div>
      <EstadoBadge estado={c.estado} />
    </button>
  )
}

export function Timeline({ dia, horario, citas, onAbrir }: { dia: Date; horario: Horario; citas: Cita[]; onAbrir: (c: Cita) => void }) {
  const slots = slotsDelDia(dia, horario, citas)
  if (slots.length === 0) return <p className="rounded-xl bg-stone-100 p-4 text-stone-700">El consultorio no atiende este día.</p>

  const filas: React.ReactNode[] = []
  let fueraDesde: Date | null = null
  slots.forEach((s, i) => {
    const canceladas = citas.filter((c) => c.estado === 'cancelada' && new Date(c.inicio).getTime() === s.inicio.getTime())
    if (s.estado === 'fuera' && !s.cita) {
      fueraDesde ??= s.inicio
      const sig = slots[i + 1]
      if (!sig || sig.estado !== 'fuera') {
        const hasta = new Date(s.inicio.getTime() + horario.slot * 60000)
        filas.push(
          <li key={'f' + i} className="flex items-center gap-3">
            <span className="w-12 shrink-0 font-display text-sm font-bold text-stone-500">{hora(fueraDesde)}</span>
            <p className="flex flex-1 items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 text-sm text-stone-600">
              <Lock className="size-4" aria-hidden="true" /> Fuera de horario hasta las {hora(hasta)}
            </p>
          </li>,
        )
        fueraDesde = null
      }
      return
    }
    const empieza = s.cita && new Date(s.cita.inicio).getTime() === s.inicio.getTime()
    if (s.cita && !empieza) return
    if (!s.cita && s.estado === 'pasado' && canceladas.length === 0) return
    filas.push(
      <li key={s.inicio.toISOString()} className="flex items-start gap-3">
        <span className="w-12 shrink-0 pt-3 font-display text-sm font-bold text-stone-500">{hora(s.inicio)}</span>
        <div className="flex-1 space-y-2">
          {canceladas.map((c) => <TarjetaCita key={c.id} c={c} onAbrir={onAbrir} />)}
          {s.cita ? <TarjetaCita c={s.cita} onAbrir={onAbrir} /> : s.estado === 'libre' && (
            <button type="button" onClick={() => abrirNuevaCita({ inicio: s.inicio })}
              className="flex min-h-12 w-full items-center gap-2 rounded-xl border-2 border-dashed border-brand-300 px-3 text-left text-sm font-semibold text-brand-800 transition-colors duration-150 hover:border-brand-600 hover:bg-brand-50"
              aria-label={`${hora(s.inicio)} libre: agendar en este horario`}>
              <Plus className="size-4" aria-hidden="true" /> Libre · toca para agendar
            </button>
          )}
        </div>
      </li>,
    )
  })
  return <ol className="space-y-2">{filas}</ol>
}
