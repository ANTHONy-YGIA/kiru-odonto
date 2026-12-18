import { addDays, startOfDay, subDays } from 'date-fns'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { GraficoAsistencia, GraficoCitasPorDia, GraficoMotivos, GraficoOcupacion } from '../components/Graficos'
import { Ilustracion } from '../components/Ilustraciones'
import { Contador, EncabezadoPagina, Esqueleto, SinDatos, tarjeta, Vacio } from '../components/ui'
import { listarCitas } from '../data/repository'
import { asistencia, citasPorDia, diasHabiles, motivosFrecuentes, ocupacion } from '../lib/estadisticas'
import { useDatos } from '../lib/useDatos'
import { useSesion } from '../store/session'

export function Reportes() {
  const consultorio = useSesion((s) => s.consultorio)
  const [periodo, setPeriodo] = useState<7 | 30>(7)
  const hoy = startOfDay(new Date())
  const desde = subDays(hoy, periodo - 1)
  const { datos: citas, error } = useDatos(() => listarCitas(desde, addDays(hoy, 1)), [periodo], { realtime: true })
  if (!consultorio) return null

  const selector = (
    <div role="group" aria-label="Periodo" className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 shadow-[var(--shadow-soft)]">
      {([7, 30] as const).map((p) => (
        <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)}
          className={`relative min-h-11 rounded-full px-5 font-semibold ${periodo === p ? 'text-white' : 'text-stone-600'}`}>
          {periodo === p && <motion.span layoutId="periodo" className="absolute inset-0 rounded-full bg-bio-900" />}
          <span className="relative">Últimos {p} días</span>
        </button>
      ))}
    </div>
  )

  if (error) return <div><EncabezadoPagina titulo="Reportes" accion={selector} /><Vacio icono={<Ilustracion nombre="error" />} titulo="No se pudieron cargar los reportes" texto={error} /></div>
  if (!citas) return (
    <div><EncabezadoPagina titulo="Reportes" accion={selector} />
      <div className="grid gap-4 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-24 rounded-3xl" />)}</div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-72 rounded-[28px]" />)}</div>
      <span role="status" className="sr-only">Cargando reportes</span>
    </div>
  )

  const pasadas = citas.filter((c) => new Date(c.inicio) <= new Date())
  const dias = diasHabiles(desde, addDays(hoy, 1), consultorio.horario)
  const a = asistencia(pasadas)
  const activas = citas.filter((c) => c.estado !== 'cancelada').length
  const concluidas = a.asistieron + a.faltaron
  // Sin citas en el periodo, los porcentajes no significan nada: null = "Sin datos aún".
  const pct = concluidas ? Math.round((a.asistieron / concluidas) * 100) : null
  const ocup = ocupacion(citas, dias, consultorio.horario)
  const promOcup = activas && ocup.length ? Math.round(ocup.reduce((s, d) => s + d.ocupacion, 0) / ocup.length) : null
  const motivos = motivosFrecuentes(citas)

  const kpis: [string, number | null, string][] = [
    ['Citas en el periodo', activas, ''],
    ['Asistencia', pct, '%'],
    ['Inasistencias', concluidas ? a.faltaron : null, ''],
    ['Ocupación promedio', promOcup, '%'],
  ]

  return (
    <div>
      <EncabezadoPagina titulo="Reportes" subtitulo="Cómo va la agenda del consultorio" accion={selector} />
      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(([t, n, s]) => (
          <div key={t} className={`${tarjeta} p-4`}>
            <p className="text-sm text-stone-600">{t}</p>
            {n === null ? <p className="mt-1.5"><SinDatos /></p> : <p className="font-display text-3xl font-semibold"><Contador valor={n} sufijo={s} /></p>}
          </div>
        ))}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className={`${tarjeta} p-5 lg:col-span-2`} aria-labelledby="r1">
          <h2 id="r1" className="mb-3 text-xl font-semibold">Citas por día</h2>
          {citas.length
            ? <GraficoCitasPorDia datos={citasPorDia(citas, dias, periodo === 7)} alto={periodo === 7 ? 240 : 260} />
            : <p className="text-stone-600">Sin datos aún: todavía no hay citas en este periodo.</p>}
        </section>
        <section className={`${tarjeta} p-5`} aria-labelledby="r2">
          <h2 id="r2" className="mb-3 text-xl font-semibold">Asistencia vs. inasistencia</h2>
          <GraficoAsistencia {...a} />
          <p className="mt-3 text-sm text-stone-600">Solo cuenta citas que ya pasaron. Los recordatorios por WhatsApp ayudan a bajar las inasistencias.</p>
        </section>
        <section className={`${tarjeta} p-5`} aria-labelledby="r3">
          <h2 id="r3" className="mb-3 text-xl font-semibold">Motivos de consulta más frecuentes</h2>
          {motivos.length ? <GraficoMotivos datos={motivos} /> : <p className="text-stone-600">Sin datos aún: todavía no hay citas en este periodo.</p>}
        </section>
        <section className={`${tarjeta} p-5 lg:col-span-2`} aria-labelledby="r4">
          <h2 id="r4" className="mb-1 text-xl font-semibold">Ocupación de la agenda</h2>
          {activas ? <GraficoOcupacion datos={ocup} /> : <p className="text-stone-600">Sin datos aún: la ocupación se calcula cuando haya citas en este periodo.</p>}
        </section>
      </div>
    </div>
  )
}
