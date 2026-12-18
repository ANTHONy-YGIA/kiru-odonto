import { addDays, isSameDay, startOfDay } from 'date-fns'
import { Check, ChevronLeft, Lock, Search, UserPlus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { crearCita, listarCitas, listarPacientes } from '../data/repository'
import { capitalizar, fechaCorta, hora, slotsDelDia } from '../lib/fechas'
import { toast, toastError, useSesion } from '../store/session'
import { MOTIVOS, type Cita, type Paciente } from '../types'
import type { NuevaCitaPreset } from './AppLayout'
import { FormPaciente } from './FormPaciente'
import { AlertaMedica, btn, Dialogo, input } from './ui'

export const avisarCambios = () => window.dispatchEvent(new Event('kiru:datos'))

export function NuevaCita({ preset, onCerrar }: { preset: NuevaCitaPreset | null; onCerrar: () => void }) {
  const consultorio = useSesion((s) => s.consultorio)
  const [paso, setPaso] = useState(1)
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [nuevo, setNuevo] = useState(false)
  const [paciente, setPaciente] = useState<Paciente | null>(null)
  const [motivo, setMotivo] = useState<string>('')
  const [duracion, setDuracion] = useState<30 | 45 | 60>(30)
  const [dia, setDia] = useState(startOfDay(new Date()))
  const [citas, setCitas] = useState<Cita[]>([])
  const [inicio, setInicio] = useState<Date | null>(null)
  const [guardando, setGuardando] = useState(false)

  const abierto = preset !== null

  useEffect(() => {
    if (!preset) return
    setBusqueda(''); setNuevo(false); setMotivo(''); setDuracion(30); setInicio(preset.inicio ?? null)
    setDia(startOfDay(preset.inicio ?? new Date()))
    setPaciente(null); setPaso(1)
    listarPacientes().then((ps) => {
      setPacientes(ps)
      if (preset.pacienteId) {
        const p = ps.find((x) => x.id === preset.pacienteId)
        if (p) { setPaciente(p); setPaso(2) }
      }
    }).catch(toastError)
  }, [preset])

  useEffect(() => {
    if (!abierto) return
    listarCitas(dia, addDays(dia, 1)).then(setCitas).catch(toastError)
  }, [abierto, dia])

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    const base = q ? pacientes.filter((p) => `${p.nombres} ${p.apellidos} ${p.dni}`.toLowerCase().includes(q)) : pacientes
    return base.slice(0, 8)
  }, [busqueda, pacientes])

  const slots = consultorio ? slotsDelDia(dia, consultorio.horario, citas, duracion) : []
  const dias = Array.from({ length: 21 }, (_, i) => addDays(startOfDay(new Date()), i))
    .filter((d) => consultorio?.horario.dias.includes(((d.getDay() + 6) % 7) + 1))

  // Si cambian duración o día, la hora elegida debe seguir libre.
  const inicioValido = inicio && slots.some((s) => s.estado === 'libre' && s.inicio.getTime() === inicio.getTime())

  async function guardar() {
    if (!consultorio || !paciente || !inicio || !motivo) return
    setGuardando(true)
    try {
      await crearCita({ consultorio_id: consultorio.id, paciente_id: paciente.id, inicio: inicio.toISOString(), duracion_min: duracion, motivo })
      toast(`Cita agendada: ${paciente.nombres.split(' ')[0]} ${paciente.apellidos.split(' ')[0]}, ${fechaCorta(inicio)} a las ${hora(inicio)}`)
      avisarCambios()
      onCerrar()
    } catch (e) {
      toastError(e)
      listarCitas(dia, addDays(dia, 1)).then(setCitas).catch(() => {})
    } finally {
      setGuardando(false)
    }
  }

  const titulos = ['¿Para quién es la cita?', '¿Qué motivo?', '¿Cuándo?']

  return (
    <Dialogo abierto={abierto} onCerrar={onCerrar} titulo="Nueva cita">
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm">
          <p className="font-semibold text-stone-700">Paso {paso} de 3 · {titulos[paso - 1]}</p>
          {paso > 1 && (
            <button type="button" className={btn.fantasma} onClick={() => setPaso(paso - 1)}>
              <ChevronLeft className="size-4" aria-hidden="true" /> Atrás
            </button>
          )}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((n) => <span key={n} className={`h-1.5 rounded-full ${n <= paso ? 'bg-brand-600' : 'bg-stone-200'}`} />)}
        </div>
      </div>

      {paso === 1 && !nuevo && (
        <div className="space-y-3">
          <p className="text-sm text-stone-700">¿Te llamó o escribió? Búscalo por nombre o DNI, o regístralo en segundos con “Paciente nuevo”.</p>
          <label htmlFor="buscar-paciente" className="sr-only">Buscar paciente por nombre o DNI</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-stone-600" aria-hidden="true" />
            <input id="buscar-paciente" autoFocus className={`${input} pl-11`} placeholder="Nombre o DNI" value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)} inputMode="search" autoComplete="off" />
          </div>
          <ul className="max-h-[42dvh] space-y-1.5 overflow-y-auto">
            {filtrados.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => { setPaciente(p); setPaso(2) }}
                  className="flex min-h-14 w-full flex-col items-start justify-center rounded-xl border border-bio-100 px-4 py-2 text-left hover:border-brand-600 hover:bg-brand-50/50">
                  <span className="font-semibold text-tinta">{p.nombres} {p.apellidos}</span>
                  <span className="flex flex-wrap items-center gap-2 text-sm text-stone-600">DNI {p.dni}
                    <AlertaMedica alergias={p.alergias} antecedentes={p.antecedentes} compacta /></span>
                </button>
              </li>
            ))}
            {filtrados.length === 0 && <li className="py-4 text-center text-stone-600">No hay pacientes con “{busqueda}”.</li>}
          </ul>
          <button type="button" className={`${btn.secundario} w-full`} onClick={() => setNuevo(true)}>
            <UserPlus className="size-5" aria-hidden="true" /> Paciente nuevo
          </button>
        </div>
      )}

      {paso === 1 && nuevo && (
        <FormPaciente
          inicial={{ dni: /^\d+$/.test(busqueda.trim()) ? busqueda.trim() : '', nombres: /^\d+$/.test(busqueda.trim()) ? '' : busqueda.trim() }}
          textoBoton="Registrar y continuar"
          onCancelar={() => setNuevo(false)}
          onGuardado={(p) => { setPacientes([p, ...pacientes]); setPaciente(p); setNuevo(false); setPaso(2) }}
        />
      )}

      {paso === 2 && paciente && (
        <div className="space-y-5">
          <PacienteElegido p={paciente} />
          <fieldset>
            <legend className="mb-2 font-semibold text-stone-800">Motivo</legend>
            <div className="flex flex-wrap gap-2">
              {MOTIVOS.map((m) => (
                <button key={m} type="button" aria-pressed={motivo === m} onClick={() => setMotivo(m)}
                  className={`min-h-11 rounded-full border px-4 font-medium transition-colors duration-150 ${motivo === m ? 'border-brand-700 bg-brand-700 text-white' : 'border-bio-100 bg-white text-stone-800 hover:border-brand-600'}`}>
                  {m}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-semibold text-stone-800">Duración</legend>
            <div className="grid grid-cols-3 gap-2">
              {([30, 45, 60] as const).map((d) => (
                <button key={d} type="button" aria-pressed={duracion === d} onClick={() => setDuracion(d)}
                  className={`min-h-12 rounded-xl border font-semibold ${duracion === d ? 'border-brand-700 bg-brand-50 text-brand-800 ring-2 ring-brand-600' : 'border-bio-100 bg-white'}`}>
                  {d} min
                </button>
              ))}
            </div>
          </fieldset>
          <button type="button" className={`${btn.primario} w-full`} disabled={!motivo} onClick={() => setPaso(3)}>
            {motivo ? 'Elegir horario' : 'Elige un motivo para seguir'}
          </button>
        </div>
      )}

      {paso === 3 && paciente && (
        <div className="space-y-4">
          <PacienteElegido p={paciente} extra={`${motivo} · ${duracion} min`} />
          <div>
            <p className="mb-2 font-semibold text-stone-800" id="dia-label">Día</p>
            <div role="group" aria-labelledby="dia-label" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
              {dias.map((d) => {
                const sel = isSameDay(d, dia)
                return (
                  <button key={d.toISOString()} type="button" aria-pressed={sel} onClick={() => setDia(d)}
                    className={`flex min-h-16 min-w-16 shrink-0 flex-col items-center justify-center rounded-2xl border text-sm ${sel ? 'border-brand-700 bg-brand-700 text-white' : 'border-bio-100 bg-white text-stone-800'}`}>
                    <span className="capitalize">{fechaCorta(d).split(' ')[0]}</span>
                    <span className="font-display text-lg font-bold">{d.getDate()}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <p className="mb-1 font-semibold text-stone-800" id="hora-label">Hora · {capitalizar(fechaCorta(dia))}</p>
            <p className="mb-2 flex items-center gap-1.5 text-sm text-stone-600"><Lock className="size-3.5" aria-hidden="true" /> Los horarios ocupados o fuera de atención no se pueden elegir.</p>
            {slots.length === 0 ? <p className="text-stone-600">Ese día el consultorio no atiende.</p> : (
              <div role="group" aria-labelledby="hora-label" className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                {slots.map((s) => {
                  const libre = s.estado === 'libre'
                  const sel = inicio?.getTime() === s.inicio.getTime()
                  const razon = s.estado === 'ocupado' ? 'ocupado' : s.estado === 'pasado' ? 'ya pasó' : s.estado === 'fuera' ? 'fuera de horario' : 'libre'
                  return (
                    <button key={s.inicio.toISOString()} type="button" disabled={!libre} aria-pressed={sel}
                      aria-label={`${hora(s.inicio)}, ${razon}`} onClick={() => setInicio(s.inicio)}
                      className={`flex min-h-12 items-center justify-center gap-1 rounded-xl border text-sm font-semibold transition-colors duration-150
                        ${sel ? 'border-brand-700 bg-brand-700 text-white' : libre ? 'border-dashed border-brand-600 bg-white text-brand-800 hover:bg-brand-50' : 'border-bio-100 bg-stone-100 text-stone-600'}`}>
                      {!libre && <Lock className="size-3.5" aria-hidden="true" />}
                      {hora(s.inicio)}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <button type="button" className={`${btn.primario} w-full`} disabled={!inicioValido || guardando} onClick={guardar}>
            <Check className="size-5" aria-hidden="true" />
            {inicioValido && inicio ? `Agendar ${fechaCorta(inicio)} a las ${hora(inicio)}` : 'Elige una hora libre'}
          </button>
        </div>
      )}
    </Dialogo>
  )
}

function PacienteElegido({ p, extra }: { p: Paciente; extra?: string }) {
  return (
    <div className="rounded-xl bg-lienzo p-3 ring-1 ring-bio-100">
      <p className="font-semibold text-tinta">{p.nombres} {p.apellidos}</p>
      <p className="text-sm text-stone-600">DNI {p.dni}{extra ? ` · ${extra}` : ''}</p>
      {(p.alergias.length > 0 || p.antecedentes.length > 0) && <div className="mt-2"><AlertaMedica alergias={p.alergias} antecedentes={p.antecedentes} compacta /></div>}
    </div>
  )
}
