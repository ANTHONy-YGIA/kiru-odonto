import { motion } from 'framer-motion'
import { AlertTriangle, Lock, Plus } from 'lucide-react'
import { hora, slotsDelDia } from '../lib/fechas'
import type { Cita, Horario } from '../types'
import { abrirNuevaCita } from './AppLayout'
import { EstadoBadge } from './EstadoCita'
import { cascada } from './ui'

export function TarjetaCita({ c, onAbrir, ahora = false, conHora }: { c: Cita; onAbrir: (c: Cita) => void; ahora?: boolean; conHora?: string }) {
  const p = c.paciente
  const alerta = p ? [...p.alergias, ...p.antecedentes] : []
  return (
    <button type="button" onClick={() => onAbrir(c)}
      className={`grid w-full grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 rounded-[20px] px-4 py-3 sm:grid-cols-[auto_1fr_auto] text-left transition-colors duration-150 ${ahora ? 'bg-bio-50 ring-2 ring-bio-500' : 'bg-lienzo hover:bg-bio-50'}`}>
      {conHora ? <span className="w-12 font-display text-base font-semibold tabular-nums">{conHora}</span> : <span />}
      <span className="min-w-0">
        <span className={`block font-semibold ${c.estado === 'cancelada' ? 'text-stone-600 line-through' : 'text-tinta'}`}>
          {p ? `${p.nombres} ${p.apellidos}` : 'Paciente'}
        </span>
        <span className="text-sm text-stone-600">
          {c.motivo} · {c.duracion_min} min
          {alerta.length > 0 && c.estado !== 'cancelada' && (
            <span className="mt-0.5 flex items-center gap-1 font-semibold text-coral-700 sm:mt-0 sm:ml-1 sm:inline-flex">
              <AlertTriangle className="size-3.5" aria-hidden="true" />{p!.alergias.length ? `Alergia: ${p!.alergias.join(', ')}` : ''}{p!.alergias.length && p!.antecedentes.length ? ' · ' : ''}{p!.antecedentes.join(', ')}
            </span>
          )}
        </span>
      </span>
      <span className="col-start-2 justify-self-start sm:col-start-3 sm:justify-self-end"><EstadoBadge estado={c.estado} /></span>
    </button>
  )
}

export function Timeline({ dia, horario, citas, onAbrir }: { dia: Date; horario: Horario; citas: Cita[]; onAbrir: (c: Cita) => void }) {
  const slots = slotsDelDia(dia, horario, citas)
  if (slots.length === 0) return <p className="rounded-[20px] bg-lienzo p-4 text-stone-700">El consultorio no atiende este día.</p>

  const ahoraMs = Date.now()
  const filas: React.ReactNode[] = []
  let fueraDesde: Date | null = null
  let marcadoAhora = false
  slots.forEach((s, i) => {
    const canceladas = citas.filter((c) => c.estado === 'cancelada' && new Date(c.inicio).getTime() === s.inicio.getTime())
    if (s.estado === 'fuera' && !s.cita) {
      fueraDesde ??= s.inicio
      const sig = slots[i + 1]
      if (!sig || sig.estado !== 'fuera') {
        const hasta = new Date(s.inicio.getTime() + horario.slot * 60000)
        filas.push(
          <motion.li key={'f' + i} variants={cascada.item} className="flex items-center gap-3 px-4 py-1.5 text-sm text-stone-600">
            <span className="w-12 font-display font-semibold tabular-nums">{hora(fueraDesde)}</span>
            <Lock className="size-4" aria-hidden="true" /> Fuera de horario hasta las {hora(hasta)}
          </motion.li>,
        )
        fueraDesde = null
      }
      return
    }
    const empieza = s.cita && new Date(s.cita.inicio).getTime() === s.inicio.getTime()
    if (s.cita && !empieza) return
    if (!s.cita && s.estado === 'pasado' && canceladas.length === 0) return
    const enCurso = !!s.cita && !marcadoAhora && ['confirmada', 'por_confirmar'].includes(s.cita.estado) &&
      new Date(s.cita.inicio).getTime() + s.cita.duracion_min * 60000 > ahoraMs
    if (enCurso) marcadoAhora = true
    filas.push(
      <motion.li key={s.inicio.toISOString()} variants={cascada.item} className="space-y-2">
        {canceladas.map((c) => <TarjetaCita key={c.id} c={c} onAbrir={onAbrir} conHora={hora(s.inicio)} />)}
        {s.cita ? <TarjetaCita c={s.cita} onAbrir={onAbrir} ahora={enCurso} conHora={hora(s.inicio)} /> : s.estado === 'libre' && (
          <button type="button" onClick={() => abrirNuevaCita({ inicio: s.inicio })}
            className="grid min-h-12 w-full grid-cols-[auto_auto_1fr] items-center gap-3 rounded-[20px] border-2 border-dashed border-bio-200 px-4 text-left font-semibold text-bio-700 transition-colors duration-150 hover:border-bio-500 hover:bg-bio-50">
            <span className="w-12 font-display tabular-nums">{hora(s.inicio)}</span>
            <Plus className="size-4" aria-hidden="true" /><span>Libre · agendar aquí</span>
          </button>
        )}
      </motion.li>,
    )
  })
  return (
    <motion.ol className="space-y-2" variants={cascada.contenedor} initial="hidden" animate="show" key={dia.toDateString()}>
      {filas}
    </motion.ol>
  )
}
