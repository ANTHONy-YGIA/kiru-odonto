import { motion, useReducedMotion } from 'framer-motion'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { Contador, SIN_DATOS } from './ui'

export const COLOR = {
  atendidas: '#62c6a5',
  confirmadas: '#12a37f',
  pendientes: '#f2c400',
  inasistencias: '#d6303a',
  canceladas: '#a8b5b0',
  tinta: '#0d2b26',
  suave: '#4f6b65',
  rejilla: '#e3eee9',
  oscuro: '#0b4d3b',
}

const tooltip = {
  contentStyle: { borderRadius: 16, border: 'none', boxShadow: '0 12px 32px -16px rgb(13 43 38 / .35)', fontFamily: 'DM Sans Variable, sans-serif' },
  labelStyle: { fontWeight: 700, color: COLOR.tinta },
}
const eje = { tick: { fill: COLOR.suave, fontSize: 12 }, axisLine: false, tickLine: false }

/** Citas por día: atendidas + inasistencias (barras apiladas). */
export function GraficoCitasPorDia({ datos, alto = 220 }: { datos: { dia: string; atendidas: number; inasistencias: number; pendientes?: number }[]; alto?: number }) {
  const animar = !useReducedMotion()
  const resumen = datos.map((d) => `${d.dia}: ${d.atendidas} atendidas, ${d.inasistencias} inasistencias`).join('; ')
  return (
    <figure className="m-0">
      <div style={{ height: alto }} aria-hidden="true">
        <ResponsiveContainer>
          <BarChart accessibilityLayer={false} data={datos} margin={{ top: 8, right: 4, left: -24, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke={COLOR.rejilla} />
            <XAxis dataKey="dia" {...eje} />
            <YAxis allowDecimals={false} {...eje} />
            <Tooltip {...tooltip} cursor={{ fill: '#e8f6f0' }} />
            <Bar dataKey="atendidas" name="Atendidas" stackId="a" fill={COLOR.atendidas} radius={[0, 0, 6, 6]} isAnimationActive={animar} animationDuration={700} />
            {datos.some((d) => d.pendientes) && <Bar dataKey="pendientes" name="Por atender" stackId="a" fill={COLOR.pendientes} isAnimationActive={animar} animationDuration={700} />}
            <Bar dataKey="inasistencias" name="Inasistencias" stackId="a" fill={COLOR.inasistencias} radius={[6, 6, 0, 0]} isAnimationActive={animar} animationDuration={700} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">Citas por día. {resumen}.</figcaption>
      <Leyenda items={[['Atendidas', COLOR.atendidas], ...(datos.some((d) => d.pendientes) ? [['Por atender', COLOR.pendientes] as [string, string]] : []), ['Inasistencias', COLOR.inasistencias]]} />
    </figure>
  )
}

/** Asistencia vs. inasistencia (dona) con porcentaje al centro. */
export function GraficoAsistencia({ asistieron, faltaron, cancelaron }: { asistieron: number; faltaron: number; cancelaron: number }) {
  const animar = !useReducedMotion()
  const total = asistieron + faltaron
  const pct = total ? Math.round((asistieron / total) * 100) : null
  const datos = [
    { n: 'Asistieron', v: asistieron, c: COLOR.confirmadas },
    { n: 'No asistieron', v: faltaron, c: COLOR.inasistencias },
    { n: 'Canceladas', v: cancelaron, c: COLOR.canceladas },
  ]
  return (
    <figure className="m-0 flex flex-wrap items-center gap-6">
      <div className="relative size-44" aria-hidden="true">
        {total + cancelaron === 0 && <span className="absolute inset-0 rounded-full border-[14px] border-bio-50" />}
        <ResponsiveContainer>
          <PieChart accessibilityLayer={false}>
            <Pie rootTabIndex={-1} data={datos} dataKey="v" nameKey="n" innerRadius="68%" outerRadius="100%" paddingAngle={2} stroke="none" isAnimationActive={animar} animationDuration={800}>
              {datos.map((d) => <Cell key={d.n} fill={d.c} />)}
            </Pie>
            <Tooltip {...tooltip} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          {pct === null
            ? <span className="max-w-24 text-sm leading-tight font-semibold text-stone-600">{SIN_DATOS}</span>
            : <span><span className="block font-display text-3xl font-semibold"><Contador valor={pct} sufijo="%" /></span><span className="text-xs text-stone-600">asistencia</span></span>}
        </div>
      </div>
      <figcaption>
        <ul className="space-y-2 text-sm">
          {datos.map((d) => (
            <li key={d.n} className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: d.c }} aria-hidden="true" />{d.n}: <b className="tabular-nums">{d.v}</b></li>
          ))}
        </ul>
        <span className="sr-only">{pct === null ? 'Asistencia: sin datos aún, no hay citas concluidas en este periodo.' : `Asistencia de ${pct} por ciento.`}</span>
      </figcaption>
    </figure>
  )
}

/** Ocupación de la agenda por día (%). */
export function GraficoOcupacion({ datos }: { datos: { dia: string; ocupacion: number }[] }) {
  const animar = !useReducedMotion()
  const prom = datos.length ? Math.round(datos.reduce((a, d) => a + d.ocupacion, 0) / datos.length) : 0
  return (
    <figure className="m-0">
      <p className="mb-2 text-sm text-stone-600">Promedio: <b className="font-display text-lg text-tinta"><Contador valor={prom} sufijo="%" /></b> de los horarios ocupados</p>
      <div className="h-52" aria-hidden="true">
        <ResponsiveContainer>
          <AreaChart accessibilityLayer={false} data={datos} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="ocup" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={COLOR.confirmadas} stopOpacity={0.35} />
                <stop offset="1" stopColor={COLOR.confirmadas} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={COLOR.rejilla} />
            <XAxis dataKey="dia" {...eje} interval="preserveStartEnd" minTickGap={18} />
            <YAxis domain={[0, 100]} unit="%" {...eje} />
            <Tooltip {...tooltip} formatter={(v) => [`${v}%`, 'Ocupación']} />
            <Area type="monotone" dataKey="ocupacion" stroke={COLOR.oscuro} strokeWidth={2.5} fill="url(#ocup)" isAnimationActive={animar} animationDuration={800} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">Ocupación de la agenda por día: {datos.map((d) => `${d.dia} ${d.ocupacion}%`).join(', ')}.</figcaption>
    </figure>
  )
}

/** Motivos de consulta más frecuentes (barras horizontales animadas, sin Recharts: más legible en móvil). */
export function GraficoMotivos({ datos }: { datos: { motivo: string; n: number }[] }) {
  const max = Math.max(1, ...datos.map((d) => d.n))
  return (
    <ol className="space-y-3">
      {datos.map((d, i) => (
        <li key={d.motivo} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="truncate font-medium">{d.motivo}</span>
          <span className="h-3 overflow-hidden rounded-full bg-bio-50" aria-hidden="true">
            <motion.span className="block h-full rounded-full" style={{ background: i === 0 ? COLOR.oscuro : COLOR.confirmadas }}
              initial={{ width: 0 }} animate={{ width: `${(d.n / max) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.05 }} />
          </span>
          <b className="text-right tabular-nums">{d.n}</b>
        </li>
      ))}
    </ol>
  )
}

function Leyenda({ items }: { items: [string, string][] }) {
  return (
    <p className="mt-2 flex flex-wrap gap-4 text-sm text-stone-600" aria-hidden="true">
      {items.map(([t, c]) => <span key={t} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: c }} />{t}</span>)}
    </p>
  )
}

/** Anillo de progreso animado para los indicadores de "Hoy". */
export function Anillo({ valor, color }: { valor: number; color: string }) {
  const r = 20, c = 2 * Math.PI * r
  return (
    <svg width="54" height="54" viewBox="0 0 52 52" aria-hidden="true" className="shrink-0 -rotate-90">
      <circle cx="26" cy="26" r={r} fill="none" stroke="#e8f6f0" strokeWidth="7" />
      <motion.circle cx="26" cy="26" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, valor))) }} transition={{ duration: 0.9, ease: 'easeOut' }} />
    </svg>
  )
}
