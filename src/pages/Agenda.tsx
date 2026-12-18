import { addDays, addWeeks, isSameDay, startOfDay, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Phone } from 'lucide-react'
import { useState } from 'react'
import { DetalleCita } from '../components/DetalleCita'
import { ESTADOS } from '../components/EstadoCita'
import { Timeline } from '../components/Timeline'
import { btn, Cargando, EncabezadoPagina } from '../components/ui'
import { abrirNuevaCita } from '../components/AppLayout'
import { listarCitas } from '../data/repository'
import { capitalizar, fechaCorta, fechaLarga, hora } from '../lib/fechas'
import { useDatos } from '../lib/useDatos'
import { useSesion } from '../store/session'
import type { Cita } from '../types'

export function Agenda() {
  const consultorio = useSesion((s) => s.consultorio)
  const [vista, setVista] = useState<'dia' | 'semana'>('dia')
  const [dia, setDia] = useState(startOfDay(new Date()))
  const [abierta, setAbierta] = useState<Cita | null>(null)
  const lunes = startOfWeek(dia, { weekStartsOn: 1 })
  const desde = vista === 'dia' ? dia : lunes
  const hasta = vista === 'dia' ? addDays(dia, 1) : addDays(lunes, 7)
  const { datos: citas, error } = useDatos(() => listarCitas(desde, hasta), [vista, dia.getTime()], { realtime: true })

  if (!consultorio) return null
  const mover = (n: number) => setDia(vista === 'dia' ? addDays(dia, n) : addWeeks(dia, n))
  const diasSemana = Array.from({ length: 7 }, (_, i) => addDays(lunes, i))
    .filter((d) => consultorio.horario.dias.includes(((d.getDay() + 6) % 7) + 1))
  const titulo = vista === 'dia' ? capitalizar(fechaLarga(dia)) : `Semana del ${fechaCorta(lunes)} al ${fechaCorta(addDays(lunes, 6))}`

  return (
    <div>
      <EncabezadoPagina titulo="Agenda" subtitulo={titulo} accion={<div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn.secundario} onClick={() => abrirNuevaCita()}><Phone className="size-5" aria-hidden="true" /> Cita por llamada o mensaje</button>
        <div role="group" aria-label="Vista" className="grid grid-cols-2 gap-1 rounded-xl bg-stone-200/70 p-1">
          {(['dia', 'semana'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}
              className={`min-h-11 rounded-lg px-4 font-semibold ${vista === v ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-700'}`}>
              {v === 'dia' ? 'Día' : 'Semana'}
            </button>
          ))}
        </div>
      </div>} />

      <div className="mb-4 flex items-center gap-2">
        <button type="button" onClick={() => mover(-1)} className="grid size-12 place-items-center rounded-xl border border-bio-100 bg-white" aria-label={vista === 'dia' ? 'Día anterior' : 'Semana anterior'}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => setDia(startOfDay(new Date()))} className="min-h-12 rounded-xl border border-bio-100 bg-white px-4 font-semibold">Hoy</button>
        <button type="button" onClick={() => mover(1)} className="grid size-12 place-items-center rounded-xl border border-bio-100 bg-white" aria-label={vista === 'dia' ? 'Día siguiente' : 'Semana siguiente'}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
        {vista === 'dia' && (
          <>
            <label htmlFor="ir-fecha" className="sr-only">Ir a fecha</label>
            <input id="ir-fecha" type="date" className="ml-auto min-h-12 rounded-xl border border-bio-100 bg-white px-3"
              value={`${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`}
              onChange={(e) => e.target.value && setDia(startOfDay(new Date(e.target.value + 'T12:00:00')))} />
          </>
        )}
      </div>

      {error && <p role="alert" className="text-coral-700">{error}</p>}
      {!citas ? <Cargando /> : vista === 'dia' ? (
        <Timeline dia={dia} horario={consultorio.horario} citas={citas} onAbrir={setAbierta} />
      ) : (
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          {diasSemana.map((d) => {
            const delDia = citas.filter((c) => isSameDay(new Date(c.inicio), d))
            const esHoy = isSameDay(d, new Date())
            return (
              <section key={d.toISOString()} aria-label={fechaLarga(d)} className={`rounded-2xl border bg-white p-2.5 ${esHoy ? 'border-brand-600 ring-1 ring-brand-600' : 'border-bio-100'}`}>
                <button type="button" onClick={() => { setDia(d); setVista('dia') }} className="mb-2 flex min-h-11 w-full items-baseline gap-2 rounded-lg px-1 text-left hover:bg-lienzo">
                  <span className="font-display text-2xl font-semibold">{d.getDate()}</span>
                  <span className="text-sm text-stone-600 capitalize">{fechaCorta(d).split(' ')[0]}</span>
                  <span className="ml-auto text-xs text-stone-600">{delDia.filter((c) => c.estado !== 'cancelada').length} citas</span>
                </button>
                <ul className="space-y-1.5">
                  {delDia.map((c) => {
                    const E = ESTADOS[c.estado]
                    return (
                      <li key={c.id}>
                        <button type="button" onClick={() => setAbierta(c)}
                          className={`flex min-h-11 w-full items-center gap-2 rounded-lg border-l-4 bg-lienzo px-2 py-1.5 text-left text-sm hover:bg-brand-50 ${E.borde}`}>
                          <span className="font-semibold text-stone-600">{hora(c.inicio)}</span>
                          <span className={`min-w-0 flex-1 truncate ${c.estado === 'cancelada' ? 'text-stone-600 line-through' : 'text-tinta'}`}>
                            {c.paciente?.nombres.split(' ')[0]} {c.paciente?.apellidos.split(' ')[0]}
                          </span>
                          <E.icono className="size-4 shrink-0 text-stone-600" aria-hidden="true" />
                          <span className="sr-only">, {E.texto}</span>
                        </button>
                      </li>
                    )
                  })}
                  {delDia.length === 0 && <li className="px-1 text-sm text-stone-600">Sin citas</li>}
                </ul>
              </section>
            )
          })}
        </div>
      )}
      <DetalleCita cita={abierta} onCerrar={() => setAbierta(null)} />
    </div>
  )
}
