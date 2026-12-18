import { AlertTriangle, Loader2, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useToasts } from '../store/session'

export const btn = {
  primario:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-brand-800 disabled:bg-stone-300 disabled:text-stone-600',
  secundario:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 font-semibold text-stone-800 transition-colors duration-150 hover:border-brand-600 hover:text-brand-800 disabled:opacity-60',
  whatsapp:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#167a3e] px-5 font-semibold text-white transition-colors duration-150 hover:bg-[#11632f]',
  peligro:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-coral-700 px-5 font-semibold text-white transition-colors duration-150 hover:bg-coral-800',
  fantasma:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 font-semibold text-brand-800 transition-colors duration-150 hover:bg-brand-50',
}

export const input =
  'block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base text-stone-900 placeholder:text-stone-500 focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-200'

export const tarjeta = 'rounded-[var(--radius-card)] border border-stone-200/80 bg-white shadow-[var(--shadow-soft)]'

export function Campo({ etiqueta, ayuda, children, id }: { etiqueta: string; ayuda?: string; children: ReactNode; id: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-stone-800">{etiqueta}</label>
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
      <span className="inline-flex items-center gap-1 rounded-lg bg-coral-50 px-2 py-1 text-xs font-semibold text-coral-800 ring-1 ring-coral-200">
        <AlertTriangle className="size-3.5" aria-hidden="true" />
        <span>{partes.join(' · ')}</span>
      </span>
    )
  return (
    <div role="note" aria-label="Alerta médica" className="flex items-start gap-3 rounded-xl border border-coral-200 bg-coral-50 p-3 text-coral-800">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-bold">Alerta médica</p>
        <p className="text-sm">{partes.join(' · ')}</p>
      </div>
    </div>
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-stone-600">
      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
      {texto}
    </div>
  )
}

export function Vacio({ icono, titulo, texto, children }: { icono: ReactNode; titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-10 text-center">
      <div className="mb-1 grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">{icono}</div>
      <p className="font-display text-lg font-bold text-stone-900">{titulo}</p>
      <p className="max-w-sm text-stone-600">{texto}</p>
      {children}
    </div>
  )
}

/** Diálogo modal nativo (<dialog>): foco atrapado y Escape para cerrar. */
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
      className={`m-0 mt-auto w-full ${ancho} max-h-[92dvh] rounded-t-3xl bg-white p-0 text-stone-800 backdrop:bg-stone-900/50 sm:m-auto sm:rounded-3xl`}
    >
      {abierto && (
        <div className="animate-subir">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-stone-100 bg-white px-5 py-4">
            <h2 id="dialogo-titulo" className="text-lg font-bold">{titulo}</h2>
            <button type="button" onClick={onCerrar} className="grid size-11 place-items-center rounded-full hover:bg-stone-100" aria-label="Cerrar">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="px-5 pt-4 pb-6">{children}</div>
        </div>
      )}
    </dialog>
  )
}

export function Toasts() {
  const { toasts, cerrar } = useToasts()
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      {toasts.map((t) => (
        <div key={t.id} className={`animate-subir pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-lg ${t.tipo === 'error' ? 'bg-coral-800' : 'bg-stone-900'}`}>
          <p className="flex-1 text-sm font-medium">{t.texto}</p>
          {t.deshacer && (
            <button type="button" className="min-h-11 rounded-lg px-3 font-bold text-brand-200 hover:bg-white/10"
              onClick={() => { t.deshacer?.(); cerrar(t.id) }}>
              Deshacer
            </button>
          )}
          <button type="button" onClick={() => cerrar(t.id)} className="grid size-11 place-items-center rounded-lg hover:bg-white/10" aria-label="Cerrar aviso">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}

export function EncabezadoPagina({ titulo, subtitulo, accion }: { titulo: string; subtitulo?: string; accion?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-stone-600">{subtitulo}</p>}
      </div>
      {accion}
    </header>
  )
}
