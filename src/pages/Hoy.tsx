import { addDays, isSameDay, startOfDay, subDays } from 'date-fns'
import { AlertTriangle, ArrowRight, CalendarCheck2, CircleDashed, Clock, UserX } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DetalleCita } from '../components/DetalleCita'
import { Timeline } from '../components/Timeline'
import { Cargando, tarjeta } from '../components/ui'
import { listarCitas } from '../data/repository'
import { capitalizar, fechaLarga, hora } from '../lib/fechas'
import { useDatos } from '../lib/useDatos'
import { useSesion } from '../store/session'
import type { Cita } from '../types'

function saludo() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function Hoy() {
  const { consultorio, perfil } = useSesion()
  const hoy = startOfDay(new Date())
  const { datos: citas, error } = useDatos(() => listarCitas(subDays(hoy, 6), addDays(hoy, 2)), [], { realtime: true })
  const [abierta, setAbierta] = useState<Cita | null>(null)

  if (!consultorio) return null
  if (error) return <p role="alert" className="text-coral-700">{error}</p>
  if (!citas) return <Cargando />

  const deHoy = citas.filter((c) => isSameDay(new Date(c.inicio), hoy))
  const manana = citas.filter((c) => isSameDay(new Date(c.inicio), addDays(hoy, 1)))
  const ahora = Date.now()
  const siguiente = deHoy.find((c) => ['confirmada', 'por_confirmar'].includes(c.estado) && new Date(c.inicio).getTime() + c.duracion_min * 60000 > ahora)
  const indicadores = [
    { n: deHoy.filter((c) => c.estado === 'confirmada').length, t: 'confirmadas hoy', I: CalendarCheck2, c: 'text-emerald-700 bg-emerald-50', to: '/app/agenda' },
    { n: manana.filter((c) => c.estado === 'por_confirmar').length, t: 'por confirmar mañana', I: CircleDashed, c: 'text-amber-800 bg-amber-50', to: '/app/confirmaciones' },
    { n: citas.filter((c) => c.estado === 'no_asistio' && new Date(c.inicio) < new Date()).length, t: 'inasistencias en 7 días', I: UserX, c: 'text-coral-700 bg-coral-50', to: '/app/agenda' },
  ]
  const actualizar = (c: Cita | null) => setAbierta(c ? citas.find((x) => x.id === c.id) ?? c : null)

  return (
    <div className="space-y-6">
      <header>
        <p className="text-stone-600">{capitalizar(fechaLarga(hoy))}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{saludo()}, {perfil?.nombre}</h1>
      </header>

      {siguiente?.paciente ? (
        <button type="button" onClick={() => setAbierta(siguiente)}
          className="block w-full overflow-hidden rounded-3xl bg-brand-800 text-left text-white shadow-[var(--shadow-lift)] transition-transform duration-150 hover:-translate-y-0.5">
          <div className="p-5">
            <p className="flex items-center gap-1.5 text-sm font-medium text-brand-100"><Clock className="size-4" aria-hidden="true" /> Siguiente paciente · {hora(siguiente.inicio)}</p>
            <p className="mt-1 font-display text-2xl font-extrabold">{siguiente.paciente.nombres} {siguiente.paciente.apellidos}</p>
            <p className="text-brand-100">{siguiente.motivo} · {siguiente.duracion_min} min</p>
            {(siguiente.paciente.alergias.length > 0 || siguiente.paciente.antecedentes.length > 0) && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-sm font-bold text-coral-700">
                <AlertTriangle className="size-4" aria-hidden="true" />
                {[...siguiente.paciente.alergias.map((a) => `Alergia: ${a}`), ...siguiente.paciente.antecedentes].join(' · ')}
              </p>
            )}
          </div>
          <div className="awayu" aria-hidden="true" />
        </button>
      ) : (
        <div className={`${tarjeta} p-5`}>
          <p className="font-display text-lg font-bold">No quedan pacientes por hoy</p>
          <p className="text-stone-600">Revisa las confirmaciones de mañana o agenda en un espacio libre.</p>
        </div>
      )}

      <section aria-label="Indicadores" className="grid grid-cols-3 gap-2 sm:gap-4">
        {indicadores.map(({ n, t, I, c, to }) => (
          <Link key={t} to={to} className={`${tarjeta} flex flex-col gap-1 p-3 hover:border-brand-300 sm:p-4`}>
            <span className={`grid size-9 place-items-center rounded-xl ${c}`}><I className="size-5" aria-hidden="true" /></span>
            <span className="font-display text-3xl font-extrabold text-stone-900">{n}</span>
            <span className="text-xs leading-tight text-stone-600 sm:text-sm">{t}</span>
          </Link>
        ))}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Agenda de hoy</h2>
          <Link to="/app/agenda" className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand-800">Ver semana <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <Timeline dia={hoy} horario={consultorio.horario} citas={deHoy} onAbrir={actualizar} />
      </section>

      <DetalleCita cita={abierta} onCerrar={() => setAbierta(null)} />
    </div>
  )
}
