import { animate, AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion'
import { AlertTriangle, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useToasts } from '../store/session'

export const btn = {
  primario:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-bio-900 px-6 font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-bio-950 disabled:bg-stone-300 disabled:text-stone-600',
  menta:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-bio-600 px-6 font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-bio-700 disabled:bg-stone-300 disabled:text-stone-600',
  secundario:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-bio-100 bg-white px-6 font-semibold text-tinta transition-colors duration-150 hover:border-bio-500 hover:text-bio-800 disabled:opacity-60',
  whatsapp:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#167a3e] px-6 font-semibold text-white transition-colors duration-150 hover:bg-[#11632f]',
  peligro:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-coral-700 px-6 font-semibold text-white transition-colors duration-150 hover:bg-coral-800',
  fantasma:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 font-semibold text-bio-800 transition-colors duration-150 hover:bg-bio-50',
}

export const input =
  'block min-h-12 w-full rounded-2xl border border-bio-100 bg-white px-4 text-base text-tinta placeholder:text-stone-600 focus:border-bio-600 focus:outline-none focus:ring-3 focus:ring-bio-100'

export const tarjeta = 'rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-soft)]'

export function Campo({ etiqueta, ayuda, children, id }: { etiqueta: string; ayuda?: string; children: ReactNode; id: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-tinta">{etiqueta}</label>
      {children}
      {ayuda && <p className="text-sm text-stone-600">{ayuda}</p>}
    </div>
  )
}

export function AlertaMedica({ alergias, antecedentes, compacta = false }: { alergias: string[]; antecedentes: string[]; compacta?: boolean }) {
  const partes = [...alergias.map((a) => `Alergia: ${a}`), ...antecedentes]
  if (partes.length === 0) return null
  if (compacta)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-coral-50 px-2.5 py-1 text-xs font-semibold text-coral-800 ring-1 ring-coral-200">
        <AlertTriangle className="size-3.5" aria-hidden="true" />
        <span>{partes.join(' · ')}</span>
      </span>
    )
  return (
    <div role="note" aria-label="Alerta médica" className="flex items-start gap-3 rounded-2xl bg-coral-50 p-3.5 text-coral-800 ring-1 ring-coral-200">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-bold">Alerta médica</p>
        <p className="text-sm">{partes.join(' · ')}</p>
      </div>
    </div>
  )
}

/** Esqueleto de carga con la forma del contenido que viene. */
export function Esqueleto({ className = '' }: { className?: string }) {
  return <div className={`esqueleto ${className}`} aria-hidden="true" />
}

export function Cargando({ texto = 'Cargando…', filas = 4 }: { texto?: string; filas?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3 py-2">
      <span className="sr-only">{texto}</span>
      <Esqueleto className="h-8 w-2/5" />
      {Array.from({ length: filas }, (_, i) => <Esqueleto key={i} className="h-16 w-full" />)}
    </div>
  )
}

export function Vacio({ icono, titulo, texto, children }: { icono: ReactNode; titulo: string; texto: string; children?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] bg-white/70 px-6 py-10 text-center ring-1 ring-bio-100">
      <div className="mb-1 text-bio-700">{icono}</div>
      <p className="font-display text-xl font-semibold text-tinta">{titulo}</p>
      <p className="max-w-sm text-stone-600">{texto}</p>
      {children}
    </motion.div>
  )
}

/** Indicador sin citas en el periodo: se dice en palabras en vez de un 0 % o 100 % engañoso. */
export const SIN_DATOS = 'Sin datos aún'
export function SinDatos({ className = '' }: { className?: string }) {
  return <span className={`font-sans font-semibold text-stone-600 ${className || 'text-base'}`}>{SIN_DATOS}</span>
}

/** Número que cuenta desde 0 al aparecer (respeta prefers-reduced-motion). */
export function Contador({ valor, sufijo = '' }: { valor: number; sufijo?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const visto = useInView(ref, { once: true })
  const reducir = useReducedMotion()
  const [n, setN] = useState(reducir ? valor : 0)
  useEffect(() => {
    if (!visto) return
    if (reducir) { setN(valor); return }
    const c = animate(0, valor, { duration: 0.7, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [visto, valor, reducir])
  return <span ref={ref} className="tabular-nums">{n}{sufijo}</span>
}

/** Variantes para listas en cascada. */
export const cascada = {
  contenedor: { hidden: {}, show: { transition: { staggerChildren: 0.035 } } },
  item: { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } },
}

/** Diálogo modal nativo (<dialog>): foco atrapado y Escape para cerrar; el contenido entra animado. */
export function Dialogo({ abierto, onCerrar, titulo, children, ancho = 'max-w-lg' }: {
  abierto: boolean; onCerrar: () => void; titulo: string; children: ReactNode; ancho?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])
  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      onClick={(e) => { if (e.target === ref.current) onCerrar() }}
      aria-labelledby="dialogo-titulo"
      className={`m-0 mt-auto w-full ${ancho} max-h-[92dvh] overflow-x-hidden rounded-t-[28px] bg-white p-0 text-tinta backdrop:bg-bio-950/50 backdrop:backdrop-blur-[2px] sm:m-auto sm:rounded-[28px]`}
    >
      {abierto && (
        <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-bio-50 bg-white px-5 py-4">
            <h2 id="dialogo-titulo" className="text-xl font-semibold">{titulo}</h2>
            <button type="button" onClick={onCerrar} className="grid size-11 place-items-center rounded-full hover:bg-bio-50" aria-label="Cerrar">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="px-5 pt-4 pb-6">{children}</div>
        </motion.div>
      )}
    </dialog>
  )
}

export function Toasts() {
  const { toasts, cerrar } = useToasts()
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-28 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-lg ${t.tipo === 'error' ? 'bg-coral-800' : 'bg-bio-950'}`}>
            <p className="flex-1 text-sm font-medium">{t.texto}</p>
            {t.deshacer && (
              <button type="button" className="min-h-11 rounded-full px-3 font-bold text-sol-300 hover:bg-white/10"
                onClick={() => { t.deshacer?.(); cerrar(t.id) }}>
                Deshacer
              </button>
            )}
            <button type="button" onClick={() => cerrar(t.id)} className="grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label="Cerrar aviso">
              <X className="size-4" aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function EncabezadoPagina({ titulo, subtitulo, accion }: { titulo: string; subtitulo?: string; accion?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-stone-600">{subtitulo}</p>}
      </div>
      {accion}
    </header>
  )
}
