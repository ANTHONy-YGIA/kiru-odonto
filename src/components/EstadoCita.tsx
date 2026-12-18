import { AnimatePresence, motion } from 'framer-motion'
import { Ban, CalendarCheck, CheckCircle2, CircleDashed, UserX } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { EstadoCita } from '../types'

// Cada estado: color + ícono + texto (nunca solo color).
export const ESTADOS: Record<EstadoCita, { texto: string; icono: LucideIcon; clase: string; borde: string }> = {
  por_confirmar: { texto: 'Por confirmar', icono: CircleDashed, clase: 'bg-amber-100 text-amber-900', borde: 'border-l-amber-500' },
  confirmada: { texto: 'Confirmada', icono: CheckCircle2, clase: 'bg-bio-100 text-bio-900', borde: 'border-l-emerald-600' },
  atendida: { texto: 'Atendida', icono: CalendarCheck, clase: 'bg-sky-100 text-sky-900', borde: 'border-l-sky-600' },
  cancelada: { texto: 'Cancelada', icono: Ban, clase: 'bg-stone-200 text-stone-700 line-through', borde: 'border-l-stone-400' },
  no_asistio: { texto: 'No asistió', icono: UserX, clase: 'bg-coral-100 text-coral-800', borde: 'border-l-coral-600' },
}

export function EstadoBadge({ estado }: { estado: EstadoCita }) {
  const e = ESTADOS[estado]
  const Icono = e.icono
  // Cambio de estado animado: la etiqueta nueva entra con un pequeño rebote.
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={estado} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }}
        transition={{ type: 'spring', stiffness: 520, damping: 26 }}
        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${e.clase}`}>
        <Icono className="size-3.5" aria-hidden="true" />
        {e.texto}
      </motion.span>
    </AnimatePresence>
  )
}
