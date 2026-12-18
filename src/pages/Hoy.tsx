import { addDays, differenceInMinutes, isSameDay, startOfDay, subDays } from 'date-fns'
import { motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, FileText, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DetalleCita } from '../components/DetalleCita'
import { Anillo, COLOR, GraficoCitasPorDia } from '../components/Graficos'
import { Ilustracion } from '../components/Ilustraciones'
import { avisarCambios } from '../components/NuevaCita'
import { Timeline } from '../components/Timeline'
import { Contador, Esqueleto, SinDatos, tarjeta } from '../components/ui'
import { listarCitas, marcarRecordatorio } from '../data/repository'
import { asistencia, citasPorDia, diasHabiles, ocupacionDia } from '../lib/estadisticas'
import { capitalizar, fechaLarga, hora, saludo } from '../lib/fechas'
import { recordarPorWhatsApp } from '../lib/recordar'
import { useDatos } from '../lib/useDatos'
import { toast, toastError, useSesion } from '../store/session'
import type { Cita } from '../types'

export function Hoy() {
  const { consultorio, perfil } = useSesion()
  const hoy = startOfDay(new Date())
  const { datos: citas, error } = useDatos(() => listarCitas(subDays(hoy, 8), addDays(hoy, 2)), [], { realtime: true })
  const [abierta, setAbierta] = useState<Cita | null>(null)

  if (!consultorio) return null
  if (error) return <p role="alert" className="text-coral-700">{error}</p>

  const cabecera = (
    <header className="mb-6">
      <p className="font-medium text-stone-600">{capitalizar(fechaLarga(hoy))}</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{saludo()}, {perfil?.nombre}</h1>
    </header>
  )
  if (!citas) return (
    <div>{cabecera}
      <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-4"><Esqueleto className="h-64 rounded-[28px]" /><div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-24 rounded-3xl" />)}</div></div>
        <div className="space-y-2">{[0, 1, 2, 3, 4, 5].map((i) => <Esqueleto key={i} className="h-16 rounded-[20px]" />)}</div>
      </div>
      <span role="status" className="sr-only">Cargando la agenda de hoy</span>
    </div>
  )

  const deHoy = citas.filter((c) => isSameDay(new Date(c.inicio), hoy))
  const manana = citas.filter((c) => isSameDay(new Date(c.inicio), addDays(hoy, 1)))
  const ahora = Date.now()
  const siguiente = deHoy.find((c) => ['confirmada', 'por_confirmar'].includes(c.estado) && new Date(c.inicio).getTime() + c.duracion_min * 60000 > ahora)
  const activasHoy = deHoy.filter((c) => c.estado !== 'cancelada')
  const confirmadasHoy = deHoy.filter((c) => c.estado === 'confirmada' || c.estado === 'atendida').length
  const porConfirmarManana = manana.filter((c) => c.estado === 'por_confirmar').length
  const semana = citas.filter((c) => new Date(c.inicio) < new Date() && new Date(c.inicio) >= subDays(hoy, 7))
  const a = asistencia(semana)
  // Sin citas en el periodo no hay porcentaje que mostrar: null = "Sin datos aún".
  const pctAsistencia = a.asistieron + a.faltaron ? Math.round((a.asistieron / (a.asistieron + a.faltaron)) * 100) : null
  const ocup = activasHoy.length ? ocupacionDia(hoy, consultorio.horario, deHoy) : null
  const dias = diasHabiles(subDays(hoy, 6), addDays(hoy, 1), consultorio.horario)
  const porDia = citasPorDia(citas, dias)
  const minutos = siguiente ? differenceInMinutes(new Date(siguiente.inicio), new Date()) : 0
  const p = siguiente?.paciente
  const alertas = p ? [...p.alergias.map((x) => `Alergia: ${x}`), ...p.antecedentes] : []

  function recordar() {
    if (!siguiente || !consultorio) return
    recordarPorWhatsApp(siguiente, consultorio).then(() => marcarRecordatorio(siguiente.id)).then(() => { toast('Recordatorio abierto en WhatsApp'); avisarCambios() }).catch(toastError)
  }

  const indicadores: { v: number; n: number | null; suf: string; t: string; c: string; to: string }[] = [
    { v: activasHoy.length ? confirmadasHoy / activasHoy.length : 0, n: activasHoy.length ? confirmadasHoy : null, suf: `/${activasHoy.length}`, t: 'confirmadas hoy', c: COLOR.confirmadas, to: '/app/agenda' },
    { v: (pctAsistencia ?? 0) / 100, n: pctAsistencia, suf: '%', t: 'asistencia semanal', c: COLOR.oscuro, to: '/app/reportes' },
    { v: manana.length ? porConfirmarManana / manana.length : 0, n: porConfirmarManana, suf: '', t: 'por confirmar mañana', c: COLOR.pendientes, to: '/app/confirmaciones' },
    { v: (ocup ?? 0) / 100, n: ocup, suf: '%', t: 'ocupación de hoy', c: '#2156d8', to: '/app/reportes' },
  ]

  return (
    <div>
      {cabecera}
      <div className="grid items-start gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-4">
          {siguiente && p ? (
            <motion.section aria-labelledby="sig-t" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-[28px] bg-bio-700 p-6 text-white shadow-[var(--shadow-lift)]">
              <span className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-white/10" aria-hidden="true" />
              <h2 id="sig-t" className="font-sans text-base font-semibold text-bio-50">Siguiente paciente</h2>
              <p className="mt-1 flex items-center gap-3">
                <span className="font-display text-6xl leading-none font-semibold tracking-[-0.04em] tabular-nums">{hora(siguiente.inicio)}</span>
                <span className="rounded-full bg-sol-300 px-3 py-1 text-sm font-bold text-bio-950">{minutos <= 0 ? 'ahora' : minutos < 60 ? `en ${minutos} min` : `en ${Math.floor(minutos / 60)} h ${minutos % 60} min`}</span>
              </p>
              <p className="mt-4 font-display text-2xl leading-tight font-semibold">{p.nombres} {p.apellidos}</p>
              <p className="text-bio-50">{siguiente.motivo} · {siguiente.duracion_min} min</p>
              {alertas.length > 0 && (
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-coral-700">
                  <AlertTriangle className="size-4" aria-hidden="true" />{alertas.join(' · ')}
                </p>
              )}
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Link to={`/app/pacientes/${p.id}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white font-semibold text-bio-900 hover:bg-bio-50">
                  <FileText className="size-5" aria-hidden="true" /> Abrir ficha
                </Link>
                <button type="button" onClick={recordar} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full font-semibold text-white ring-2 ring-white/60 hover:bg-white/10">
                  <MessageCircle className="size-5" aria-hidden="true" /> Recordar
                </button>
              </div>
            </motion.section>
          ) : (
            <section className={`${tarjeta} flex flex-col items-center p-6 text-center`}>
              <Ilustracion nombre="alDia" size={110} />
              <h2 className="mt-2 text-xl font-semibold">No quedan pacientes por hoy</h2>
              <p className="text-stone-600">Revisa las confirmaciones de mañana o agenda en un espacio libre.</p>
              <Link to="/app/confirmaciones" className="mt-3 inline-flex min-h-11 items-center gap-1 font-semibold text-bio-700">Ir a confirmaciones <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </section>
          )}

          <section aria-label="Indicadores" className="grid grid-cols-2 gap-3">
            {indicadores.map((x, i) => (
              <motion.div key={x.t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                <Link to={x.to} className={`${tarjeta} flex items-center gap-3 p-3.5 hover:ring-2 hover:ring-bio-200`}>
                  <Anillo valor={x.v} color={x.c} />
                  <span className="min-w-0">
                    {x.n === null
                      ? <span className="block leading-tight"><SinDatos className="text-sm" /><span className="sr-only">:</span></span>
                      : <span className="block font-display text-2xl leading-none font-semibold"><Contador valor={x.n} />{x.suf}</span>}
                    <span className="text-[13px] leading-tight text-stone-600">{x.t}</span>
                  </span>
                </Link>
              </motion.div>
            ))}
          </section>

          <section className={`${tarjeta} p-5`} aria-labelledby="sem-t">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 id="sem-t" className="text-xl font-semibold">Esta semana</h2>
              <Link to="/app/reportes" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-bio-700">Reportes <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
            {porDia.some((d) => d.atendidas || d.inasistencias || d.pendientes)
              ? <GraficoCitasPorDia datos={porDia} alto={170} />
              : <p className="py-6 text-center text-stone-600">Sin datos aún: todavía no hay citas esta semana.</p>}
          </section>
        </div>

        <section className={`${tarjeta} p-5 sm:p-6`} aria-labelledby="agenda-t">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 id="agenda-t" className="text-2xl font-semibold">Agenda de hoy</h2>
            <Link to="/app/agenda" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-bio-700">Ver semana <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <Timeline dia={hoy} horario={consultorio.horario} citas={deHoy} onAbrir={(c) => setAbierta(citas.find((x) => x.id === c.id) ?? c)} />
        </section>
      </div>
      <DetalleCita cita={abierta} onCerrar={() => setAbierta(null)} />
    </div>
  )
}
