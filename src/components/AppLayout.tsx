import {
  CalendarClock, CalendarDays, Hourglass, Home, Menu, MessageCircleMore, Plus, RotateCcw, Settings, Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSesion } from '../store/session'
import { Isotipo } from './Logo'
import { NuevaCita } from './NuevaCita'
import { Cargando } from './ui'

const principales = [
  { to: '/app/hoy', texto: 'Hoy', icono: Home },
  { to: '/app/agenda', texto: 'Agenda', icono: CalendarDays },
  { to: '/app/pacientes', texto: 'Pacientes', icono: Users },
]
const secundarias = [
  { to: '/app/confirmaciones', texto: 'Confirmaciones', icono: MessageCircleMore },
  { to: '/app/espera', texto: 'Lista de espera', icono: Hourglass },
  { to: '/app/recall', texto: 'Recall', icono: RotateCcw },
  { to: '/app/ajustes', texto: 'Ajustes', icono: Settings },
]

// Evento global para abrir "Nueva cita" desde cualquier pantalla (con datos precargados).
export interface NuevaCitaPreset { pacienteId?: string; inicio?: Date }
export const abrirNuevaCita = (preset: NuevaCitaPreset = {}) =>
  window.dispatchEvent(new CustomEvent<NuevaCitaPreset>('kiru:nueva-cita', { detail: preset }))

export function AppLayout() {
  const { estado, consultorio, perfil, cargar } = useSesion()
  const [preset, setPreset] = useState<NuevaCitaPreset | null>(null)
  const loc = useLocation()

  useEffect(() => { void cargar() }, [cargar])
  useEffect(() => {
    const h = (e: Event) => setPreset((e as CustomEvent<NuevaCitaPreset>).detail)
    window.addEventListener('kiru:nueva-cita', h)
    return () => window.removeEventListener('kiru:nueva-cita', h)
  }, [])

  if (estado === 'cargando' && !consultorio) return <Cargando texto="Abriendo tu consultorio…" />
  if (estado === 'sin_sesion') return <Navigate to="/acceso" replace />
  if (estado === 'sin_consultorio') return <Navigate to="/acceso?paso=consultorio" replace />

  const enMas = secundarias.some((s) => loc.pathname.startsWith(s.to)) || loc.pathname === '/app/mas'

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:rounded-lg focus:bg-white focus:p-3">
        Saltar al contenido
      </a>

      {/* Barra lateral (≥1024 px) */}
      <div className="hidden border-r border-stone-200 bg-white lg:block">
      <aside className="sticky top-0 flex h-dvh flex-col">
        <div className="awayu" aria-hidden="true" />
        <div className="flex items-center gap-3 px-5 pt-5 pb-4">
          <Isotipo className="size-10" />
          <div className="min-w-0">
            <p className="truncate font-display font-extrabold text-stone-900">{consultorio?.nombre}</p>
            <p className="truncate text-sm text-stone-600">{perfil?.nombre}{consultorio?.es_demo ? ' · demo' : ''}</p>
          </div>
        </div>
        <div className="px-4 pb-4">
          <button type="button" onClick={() => abrirNuevaCita()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-700 font-semibold text-white shadow-[var(--shadow-lift)] hover:bg-brand-800">
            <Plus className="size-5" aria-hidden="true" /> Nueva cita
          </button>
        </div>
        <nav aria-label="Principal" className="flex-1 space-y-1 overflow-y-auto px-3">
          {[...principales, ...secundarias].map((l, i) => (
            <div key={l.to}>
              {i === principales.length && <hr className="mx-3 my-3 border-stone-200" />}
              <NavLink to={l.to} className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition-colors duration-150 ${isActive ? 'bg-brand-50 text-brand-800' : 'text-stone-700 hover:bg-stone-100'}`}>
                <l.icono className="size-5" aria-hidden="true" />
                {l.texto}
              </NavLink>
            </div>
          ))}
        </nav>
        <p className="px-5 py-4 text-xs text-stone-500">KiruOdonto · “kiru” es diente en quechua</p>
      </aside>
      </div>

      <div className="min-w-0">
        {/* Cabecera móvil */}
        <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur lg:hidden">
          <div className="awayu" aria-hidden="true" />
          <div className="flex items-center gap-3 px-4 py-2.5">
            <Isotipo className="size-8" />
            <p className="truncate font-display font-extrabold text-stone-900">{consultorio?.nombre}</p>
            {consultorio?.es_demo && <span className="ml-auto rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">Demo</span>}
          </div>
        </header>

        <main id="contenido" className="mx-auto w-full max-w-5xl px-4 pt-5 pb-32 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
          <Outlet />
        </main>

        {/* Botón flotante en la zona del pulgar (móvil) */}
        <button type="button" onClick={() => abrirNuevaCita()}
          className="fixed right-4 bottom-24 z-40 flex min-h-14 items-center gap-2 rounded-full bg-brand-700 pr-5 pl-4 font-semibold text-white shadow-[var(--shadow-lift)] hover:bg-brand-800 lg:hidden">
          <Plus className="size-6" aria-hidden="true" /> Nueva cita
        </button>

        {/* Barra inferior (móvil) */}
        <nav aria-label="Principal" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white lg:hidden">
          <ul className="grid grid-cols-4">
            {principales.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${isActive ? 'text-brand-800' : 'text-stone-600'}`}>
                  {({ isActive }) => (<>
                    <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${isActive ? 'bg-brand-100' : ''}`}>
                      <l.icono className="size-5" aria-hidden="true" />
                    </span>
                    {l.texto}
                  </>)}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink to="/app/mas" aria-current={enMas ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${enMas ? 'text-brand-800' : 'text-stone-600'}`}>
                <span className={`grid h-8 w-14 place-items-center rounded-full ${enMas ? 'bg-brand-100' : ''}`}>
                  <Menu className="size-5" aria-hidden="true" />
                </span>
                Más
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>

      <NuevaCita preset={preset} onCerrar={() => setPreset(null)} />
    </div>
  )
}

export function Mas() {
  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Más opciones</h1>
      <ul className="space-y-2">
        {secundarias.map((l) => (
          <li key={l.to}>
            <NavLink to={l.to} className="flex min-h-14 items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 font-semibold text-stone-800 hover:border-brand-600">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><l.icono className="size-5" aria-hidden="true" /></span>
              {l.texto}
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="mt-6 flex items-center gap-2 text-sm text-stone-600"><CalendarClock className="size-4" aria-hidden="true" /> Tus datos se guardan en la nube del consultorio.</p>
    </div>
  )
}
