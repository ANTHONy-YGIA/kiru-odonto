import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  BarChart3, CalendarDays, FlaskConical, Home, Hourglass, LogOut, Menu, MessageCircleMore, Plus, RotateCcw, Search, Settings, Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { cerrarSesion, tipoCuenta } from '../data/repository'
import { useSesion } from '../store/session'
import { Isotipo, Logo } from './Logo'
import { NuevaCita } from './NuevaCita'
import { btn, Cargando } from './ui'

const principales = [
  { to: '/app/hoy', texto: 'Hoy', icono: Home },
  { to: '/app/agenda', texto: 'Agenda', icono: CalendarDays },
  { to: '/app/pacientes', texto: 'Pacientes', icono: Users },
]
const escritorioExtra = [
  { to: '/app/reportes', texto: 'Reportes', icono: BarChart3 },
  { to: '/app/confirmaciones', texto: 'Confirmaciones', icono: MessageCircleMore },
]
export const secundarias = [
  { to: '/app/reportes', texto: 'Reportes', icono: BarChart3, soloMovil: true },
  { to: '/app/confirmaciones', texto: 'Confirmaciones', icono: MessageCircleMore, soloMovil: true },
  { to: '/app/espera', texto: 'Lista de espera', icono: Hourglass },
  { to: '/app/recall', texto: 'Recall', icono: RotateCcw },
  { to: '/app/ajustes', texto: 'Ajustes', icono: Settings },
]

// Evento global para abrir "Nueva cita" desde cualquier pantalla (con datos precargados).
export interface NuevaCitaPreset { pacienteId?: string; inicio?: Date }
export const abrirNuevaCita = (preset: NuevaCitaPreset = {}) =>
  window.dispatchEvent(new CustomEvent<NuevaCitaPreset>('kiru:nueva-cita', { detail: preset }))

export function AppLayout() {
  const { estado, consultorio, perfil, cargar, limpiar } = useSesion()
  const [preset, setPreset] = useState<NuevaCitaPreset | null>(null)
  const loc = useLocation()
  const navigate = useNavigate()
  const outlet = useOutlet()
  const reducir = useReducedMotion()

  useEffect(() => { void cargar() }, [cargar])
  useEffect(() => {
    const h = (e: Event) => setPreset((e as CustomEvent<NuevaCitaPreset>).detail)
    window.addEventListener('kiru:nueva-cita', h)
    return () => window.removeEventListener('kiru:nueva-cita', h)
  }, [])

  async function salir() {
    await cerrarSesion()
    limpiar()
    navigate(consultorio?.es_demo ? '/' : '/consultorio')
  }

  if (estado === 'cargando' && !consultorio) return <div className="mx-auto max-w-3xl p-6"><Cargando texto="Abriendo el consultorio…" /></div>
  if (estado === 'sin_sesion') return <Navigate to="/consultorio" replace />
  if (estado === 'sin_consultorio') return <SinConsultorio onSalir={salir} />
  if (perfil?.debe_cambiar_clave) return <Navigate to="/consultorio/clave" replace />

  const enMas = secundarias.filter((s) => !s.soloMovil).some((s) => loc.pathname.startsWith(s.to)) || loc.pathname === '/app/mas'
  const enMasMovil = secundarias.some((s) => loc.pathname.startsWith(s.to)) || loc.pathname === '/app/mas'
  const demo = consultorio?.es_demo

  return (
    <div className="min-h-dvh">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:rounded-xl focus:bg-white focus:p-3">
        Saltar al contenido
      </a>

      {demo && (
        <div role="note" className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-sol-300 px-4 py-2 text-center text-sm font-bold text-bio-950">
          <FlaskConical className="size-4 shrink-0" aria-hidden="true" />
          Modo demostración · datos ficticios
          <button type="button" onClick={salir} className="ml-2 min-h-8 rounded-full px-3 underline underline-offset-2 hover:bg-white/40">Salir</button>
        </div>
      )}

      {/* Barra superior (≥1024 px): navegación en píldoras */}
      <header className={`sticky z-40 hidden items-center gap-4 bg-lienzo/90 px-6 py-3 backdrop-blur lg:flex xl:px-10 ${demo ? 'top-9' : 'top-0'}`}>
        <Link to="/app/hoy" className="shrink-0"><Logo variante="horizontal" alto={40} /></Link>
        <nav aria-label="Principal" className="mx-auto flex gap-1 rounded-full bg-white p-1.5 shadow-[var(--shadow-soft)]">
          {[...principales, ...escritorioExtra].map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) =>
              `relative ${escritorioExtra.includes(l) ? 'hidden xl:inline-flex' : 'inline-flex'} min-h-10 items-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors duration-150 ${isActive ? 'text-white' : 'text-stone-600 hover:text-tinta'}`}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="pildora" className="absolute inset-0 rounded-full bg-bio-900" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                <l.icono className="relative size-4" aria-hidden="true" /><span className="relative">{l.texto}</span>
              </>)}
            </NavLink>
          ))}
          <NavLink to="/app/mas" aria-current={enMas ? 'page' : undefined}
            className={`relative inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[15px] font-semibold ${enMas ? 'text-white' : 'text-stone-600 hover:text-tinta'}`}>
            {enMas && <motion.span layoutId="pildora" className="absolute inset-0 rounded-full bg-bio-900" />}
            <Menu className="relative size-4" aria-hidden="true" /><span className="relative">Más</span>
          </NavLink>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/app/pacientes" className="grid size-11 place-items-center rounded-full bg-white shadow-[var(--shadow-soft)] hover:text-bio-700" aria-label="Buscar paciente">
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <button type="button" onClick={() => abrirNuevaCita()} className={`${btn.menta} min-h-11 px-3 xl:px-6`} aria-label="Nueva cita">
            <Plus className="size-5" aria-hidden="true" /> <span className="hidden xl:inline">Nueva cita</span>
          </button>
          <span className="grid size-11 place-items-center rounded-full bg-sol-300 font-display font-semibold text-bio-950" title={perfil?.nombre} aria-hidden="true">
            {perfil?.nombre.replace(/^Dra?\.\s*/, '').charAt(0)}
          </span>
        </div>
      </header>

      {/* Cabecera móvil: solo el isotipo */}
      <header className={`sticky z-40 flex items-center gap-3 bg-lienzo/90 px-4 py-2.5 backdrop-blur lg:hidden ${demo ? 'top-9' : 'top-0'}`}>
        <Link to="/app/hoy" aria-label="Bio Salud-Oral, ir a Hoy"><Isotipo size={36} /></Link>
        <div className="min-w-0 leading-tight">
          <p className="truncate font-display font-semibold">{perfil?.nombre}</p>
          <p className="text-xs text-stone-600">{perfil?.rol === 'doctor' ? 'Doctor' : 'Asistente'} · {consultorio?.nombre}</p>
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-6xl px-4 pt-3 pb-36 sm:px-6 lg:px-10 lg:pt-6 lg:pb-14">
        {/* Transición entre páginas; si el sistema pide reducir movimiento, no hay transición. */}
        {reducir ? <div>{outlet}</div> : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
              {outlet}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Botón flotante en la zona del pulgar (móvil) */}
      <button type="button" onClick={() => abrirNuevaCita()} aria-label="Nueva cita"
        className="fixed right-5 bottom-28 z-40 grid size-16 place-items-center rounded-full bg-bio-600 text-white shadow-[var(--shadow-lift)] transition-transform duration-150 hover:bg-bio-700 active:scale-95 lg:hidden">
        <Plus className="size-7" aria-hidden="true" />
      </button>

      {/* Barra inferior flotante (móvil) */}
      <nav aria-label="Principal" className="pb-safe fixed inset-x-4 bottom-4 z-40 rounded-full bg-white p-2 shadow-[0_14px_30px_-10px_rgb(13_43_38/0.35)] lg:hidden">
        <ul className="flex items-center justify-around">
          {[...principales, { to: '/app/mas', texto: 'Más', icono: Menu }].map((l) => {
            const activo = l.to === '/app/mas' ? enMasMovil : loc.pathname.startsWith(l.to)
            return (
              <li key={l.to}>
                <Link to={l.to} aria-current={activo ? 'page' : undefined}
                  className={`relative flex min-h-12 min-w-14 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold ${activo ? 'text-white' : 'text-stone-600'}`}>
                  {activo && <motion.span layoutId="pildora-movil" className="absolute inset-0 rounded-full bg-bio-900" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  <l.icono className="relative size-5" aria-hidden="true" />
                  <span className={activo ? 'relative' : 'sr-only'}>{l.texto}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <NuevaCita preset={preset} onCerrar={() => setPreset(null)} />
    </div>
  )
}

function SinConsultorio({ onSalir }: { onSalir: () => void }) {
  const navigate = useNavigate()
  // Un paciente que entra por error al panel va a su portal.
  useEffect(() => { void tipoCuenta().then(({ tipo }) => { if (tipo === 'paciente') navigate('/portal', { replace: true }) }) }, [navigate])
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <Logo alto={52} />
      <h1 className="text-2xl font-semibold">Tu cuenta aún no está vinculada al consultorio</h1>
      <p className="text-stone-700">Pide al doctor que te agregue como asistente desde Ajustes, o revisa que entraste con el correo correcto.</p>
      <button type="button" className={btn.secundario} onClick={onSalir}><LogOut className="size-5" aria-hidden="true" /> Cerrar sesión</button>
    </main>
  )
}

export function Mas() {
  const { consultorio, limpiar } = useSesion()
  const navigate = useNavigate()
  return (
    <div>
      <h1 className="mb-5 text-3xl font-semibold">Más opciones</h1>
      <ul className="space-y-2">
        {secundarias.map((l) => (
          <li key={l.to} className={l.soloMovil ? 'xl:hidden' : ''}>
            <NavLink to={l.to} className="flex min-h-16 items-center gap-3 rounded-3xl bg-white px-4 font-semibold text-tinta shadow-[var(--shadow-soft)] hover:ring-2 hover:ring-bio-200">
              <span className="grid size-11 place-items-center rounded-2xl bg-bio-50 text-bio-700"><l.icono className="size-5" aria-hidden="true" /></span>
              {l.texto}
            </NavLink>
          </li>
        ))}
        <li>
          <button type="button" onClick={async () => { await cerrarSesion(); limpiar(); navigate(consultorio?.es_demo ? '/' : '/consultorio') }}
            className="flex min-h-16 w-full items-center gap-3 rounded-3xl bg-white px-4 font-semibold text-coral-700 shadow-[var(--shadow-soft)]">
            <span className="grid size-11 place-items-center rounded-2xl bg-coral-50"><LogOut className="size-5" aria-hidden="true" /></span>
            {consultorio?.es_demo ? 'Salir de la demostración' : 'Cerrar sesión'}
          </button>
        </li>
      </ul>
    </div>
  )
}
