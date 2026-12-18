import { motion } from 'framer-motion'
import { AlertTriangle, ArrowLeft, CalendarPlus, CheckCircle2, Circle, CircleDot, MessageCircle, Plus, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { abrirNuevaCita } from '../components/AppLayout'
import { EstadoBadge } from '../components/EstadoCita'
import { avisarCambios } from '../components/NuevaCita'
import { Ilustracion } from '../components/Ilustraciones'
import { Odontograma } from '../components/Odontograma'
import { btn, Campo, Cargando, Dialogo, input, tarjeta, Vacio } from '../components/ui'
import {
  actualizarPaciente, agregarEvolucion, agregarPaso, cambiarEstadoPaso, citasDePaciente, crearPlan, listarEvoluciones,
  listarHallazgos, listarPlanes, marcarRecordatorio, obtenerPaciente, pacienteTieneCuenta,
} from '../data/repository'
import { capitalizar, edad, fechaCorta, fechaISO, fechaLarga, hora } from '../lib/fechas'
import { recordarPorWhatsApp } from '../lib/recordar'
import { useDatos } from '../lib/useDatos'
import { toast, toastError, useSesion } from '../store/session'
import { MOTIVOS, type EstadoPaso, type Hallazgo, type Paciente, type Plan } from '../types'

const TABS = [['odontograma', 'Odontograma'], ['evolucion', 'Evolución'], ['plan', 'Plan de tratamiento'], ['datos', 'Datos y alertas']] as const
type Tab = (typeof TABS)[number][0]

const piezasDe = (s: string) => s.split(/[,\s]+/).map(Number).filter((n) => n >= 11 && n <= 48)

export function Ficha() {
  const { id = '' } = useParams()
  const consultorio = useSesion((s) => s.consultorio)
  const [tab, setTab] = useState<Tab>('odontograma')
  const { datos, error, recargar, setDatos } = useDatos(async () => {
    const [paciente, citas, hallazgos] = await Promise.all([obtenerPaciente(id), citasDePaciente(id), listarHallazgos(id)])
    return { paciente, citas, hallazgos }
  }, [id], { realtime: true })

  if (error) return <p role="alert" className="text-coral-700">{error}</p>
  if (!datos || !consultorio) return <Cargando />
  const { paciente: p, citas, hallazgos } = datos
  if (!p) return <Vacio icono={<Ilustracion nombre="pacientes" />} titulo="Paciente no encontrado" texto="Puede que se haya eliminado."><Link to="/app/pacientes" className={btn.secundario}>Volver a pacientes</Link></Vacio>

  const proxima = [...citas].reverse().find((c) => new Date(c.inicio).getTime() > Date.now() && ['por_confirmar', 'confirmada'].includes(c.estado))
  const e = edad(p.fecha_nacimiento)

  function recordar() {
    if (!proxima || !consultorio) return
    recordarPorWhatsApp({ ...proxima, paciente: p! }, consultorio).then(() => marcarRecordatorio(proxima.id)).then(() => { toast('Recordatorio abierto en WhatsApp'); avisarCambios() }).catch(toastError)
  }

  return (
    <div className="space-y-5">
      <Link to="/app/pacientes" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-bio-800"><ArrowLeft className="size-4" aria-hidden="true" /> Pacientes</Link>

      <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center gap-4 rounded-[28px] bg-bio-900 p-5 text-white sm:p-6">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-sol-300 font-display text-2xl font-semibold text-bio-950" aria-hidden="true">{p.nombres[0]}{p.apellidos[0]}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{p.nombres} {p.apellidos}</h1>
          <p className="text-bio-100">DNI {p.dni}{e !== null ? ` · ${e} años` : ''}{p.celular ? ` · ${p.celular}` : ''}</p>
          {proxima && <p className="mt-1 text-sm text-bio-50">Próxima cita: <b>{fechaCorta(proxima.inicio)} a las {hora(proxima.inicio)}</b> · {proxima.motivo}</p>}
          {(p.alergias.length > 0 || p.antecedentes.length > 0) && (
            <p role="note" className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-coral-700">
              <AlertTriangle className="size-4" aria-hidden="true" /> Alerta médica · {[...p.alergias.map((x) => `Alergia: ${x}`), ...p.antecedentes].join(' · ')}
            </p>
          )}
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto">
          {proxima && <button type="button" className={btn.whatsapp} onClick={recordar}><MessageCircle className="size-5" aria-hidden="true" /> Recordar cita por WhatsApp</button>}
          <button type="button" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 font-semibold text-bio-900 hover:bg-bio-50" onClick={() => abrirNuevaCita({ pacienteId: p.id })}><CalendarPlus className="size-5" aria-hidden="true" /> Nueva cita</button>
        </div>
      </motion.header>

      <div role="tablist" aria-label="Historia clínica" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-[var(--shadow-soft)] sm:w-max">
        {TABS.map(([v, t]) => (
          <button key={v} role="tab" id={`tab-${v}`} aria-selected={tab === v} aria-controls={`panel-${v}`} type="button" onClick={() => setTab(v)}
            className={`relative min-h-11 shrink-0 rounded-full px-4 font-semibold transition-colors duration-150 ${tab === v ? 'text-bio-950' : 'text-stone-600 hover:text-tinta'}`}>
            {tab === v && <motion.span layoutId="tab-ficha" className="absolute inset-0 rounded-full bg-bio-100" />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="rounded-[28px] bg-white p-4 shadow-[var(--shadow-soft)] sm:p-6">
        {tab === 'odontograma' && (
          <Odontograma pacienteId={p.id} hallazgos={hallazgos}
            setHallazgos={(h: Hallazgo[]) => setDatos({ ...datos, hallazgos: h })} />
        )}
        {tab === 'evolucion' && <Evolucion pacienteId={p.id} />}
        {tab === 'plan' && <PlanTratamiento pacienteId={p.id} />}
        {tab === 'datos' && <Datos p={p} onGuardado={recargar} citas={citas} />}
      </section>
    </div>
  )
}

function Evolucion({ pacienteId }: { pacienteId: string }) {
  const consultorio = useSesion((s) => s.consultorio)
  const { datos, recargar } = useDatos(() => listarEvoluciones(pacienteId), [pacienteId])
  const [abierto, setAbierto] = useState(false)
  const [f, setF] = useState({ fecha: fechaISO(new Date()), procedimiento: 'Control', piezas: '', nota: '' })

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (!consultorio) return
    try {
      await agregarEvolucion(consultorio.id, { paciente_id: pacienteId, fecha: f.fecha, procedimiento: f.procedimiento, piezas: piezasDe(f.piezas), nota: f.nota.trim() })
      toast('Nota de sesión agregada')
      setAbierto(false); setF({ ...f, piezas: '', nota: '' }); recargar()
    } catch (err) { toastError(err) }
  }

  if (!datos) return <Cargando />
  return (
    <div className="space-y-4">
      {!abierto ? (
        <button type="button" className={btn.primario} onClick={() => setAbierto(true)}><Plus className="size-5" aria-hidden="true" /> Agregar nota de sesión</button>
      ) : (
        <form onSubmit={guardar} className={`${tarjeta} space-y-3 p-4`}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo etiqueta="Fecha" id="ev-fecha"><input id="ev-fecha" type="date" required className={input} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} /></Campo>
            <Campo etiqueta="Procedimiento" id="ev-proc">
              <select id="ev-proc" className={input} value={f.procedimiento} onChange={(e) => setF({ ...f, procedimiento: e.target.value })}>
                {MOTIVOS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Piezas" id="ev-piezas" ayuda="Ej.: 36, 46"><input id="ev-piezas" inputMode="numeric" className={input} value={f.piezas} onChange={(e) => setF({ ...f, piezas: e.target.value })} /></Campo>
          </div>
          <Campo etiqueta="Nota" id="ev-nota"><textarea id="ev-nota" rows={3} required className={`${input} py-3`} value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} /></Campo>
          <div className="flex gap-2"><button type="submit" className={btn.primario}>Guardar nota</button><button type="button" className={btn.secundario} onClick={() => setAbierto(false)}>Cancelar</button></div>
        </form>
      )}
      {datos.length === 0 ? <Vacio icono={<Ilustracion nombre="agenda" />} titulo="Aún no hay sesiones" texto="Registra lo que se hizo en cada consulta para tener la historia completa." /> : (
        <ol className="relative space-y-4 border-l-2 border-brand-200 pl-5">
          {datos.map((ev) => (
            <li key={ev.id} className="relative">
              <span className="absolute top-1.5 -left-[27px] size-3 rounded-full bg-brand-600 ring-4 ring-stone-50" aria-hidden="true" />
              <p className="text-sm text-stone-600">{capitalizar(fechaLarga(ev.fecha + 'T12:00:00'))}</p>
              <p className="font-semibold text-tinta">{ev.procedimiento}{ev.piezas.length ? ` · piezas ${ev.piezas.join(', ')}` : ''}</p>
              {ev.nota && <p className="text-stone-700">{ev.nota}</p>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

const PASO: Record<EstadoPaso, { t: string; I: typeof Circle; c: string; sig: EstadoPaso }> = {
  pendiente: { t: 'Pendiente', I: Circle, c: 'text-stone-600 bg-stone-100', sig: 'en_curso' },
  en_curso: { t: 'En curso', I: CircleDot, c: 'text-amber-900 bg-amber-100', sig: 'hecho' },
  hecho: { t: 'Hecho', I: CheckCircle2, c: 'text-emerald-900 bg-emerald-100', sig: 'pendiente' },
}

function PlanTratamiento({ pacienteId }: { pacienteId: string }) {
  const consultorio = useSesion((s) => s.consultorio)
  const { datos, recargar, setDatos } = useDatos(() => listarPlanes(pacienteId), [pacienteId])
  const [titulo, setTitulo] = useState('')

  async function cambiar(plan: Plan, pasoId: string, estado: EstadoPaso) {
    if (!datos) return
    setDatos(datos.map((pl) => pl.id !== plan.id ? pl : { ...pl, plan_pasos: pl.plan_pasos.map((s) => s.id === pasoId ? { ...s, estado } : s) }))
    try { await cambiarEstadoPaso(pasoId, estado) } catch (e) { toastError(e); recargar() }
  }

  async function nuevoPlan(e: FormEvent) {
    e.preventDefault()
    if (!consultorio || !titulo.trim()) return
    try { await crearPlan(consultorio.id, pacienteId, titulo.trim()); setTitulo(''); recargar(); toast('Plan creado') } catch (err) { toastError(err) }
  }

  if (!datos) return <Cargando />
  return (
    <div className="space-y-5">
      {datos.map((plan) => {
        const hechos = plan.plan_pasos.filter((s) => s.estado === 'hecho').length
        const pct = plan.plan_pasos.length ? Math.round((hechos / plan.plan_pasos.length) * 100) : 0
        return (
          <article key={plan.id} className={`${tarjeta} p-4`}>
            <h3 className="text-lg font-bold">{plan.titulo}</h3>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progreso de ${plan.titulo}`}>
                <div className="h-full rounded-full bg-brand-600 transition-all duration-200" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-sm font-semibold text-stone-700">{hechos} de {plan.plan_pasos.length}</span>
            </div>
            <ol className="mt-4 space-y-2">
              {plan.plan_pasos.map((s) => {
                const E = PASO[s.estado]
                return (
                  <li key={s.id} className="flex items-center gap-3 rounded-xl bg-lienzo p-3">
                    <span className="font-display text-sm font-bold text-stone-600">S{s.sesion_estimada}</span>
                    <div className="min-w-0 flex-1">
                      <p className={`font-semibold ${s.estado === 'hecho' ? 'text-stone-600' : 'text-tinta'}`}>{s.procedimiento}</p>
                      {s.piezas.length > 0 && <p className="text-sm text-stone-600">Piezas {s.piezas.join(', ')}</p>}
                    </div>
                    <button type="button" onClick={() => cambiar(plan, s.id, E.sig)} aria-label={`${s.procedimiento}: ${E.t}. Cambiar a ${PASO[E.sig].t}`}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${E.c}`}>
                      <E.I className="size-4" aria-hidden="true" /> {E.t}
                    </button>
                  </li>
                )
              })}
            </ol>
            <NuevoPaso planId={plan.id} siguiente={plan.plan_pasos.length + 1} onListo={recargar} />
          </article>
        )
      })}
      {datos.length === 0 && <Vacio icono={<Ilustracion nombre="alDia" />} titulo="Sin plan de tratamiento" texto="Crea un plan para ordenar los pasos y que el paciente vea su avance." />}
      <form onSubmit={nuevoPlan} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="plan-titulo" className="sr-only">Nombre del nuevo plan</label>
        <input id="plan-titulo" className={input} placeholder="Nombre del nuevo plan (ej.: Rehabilitación posterior)" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <button type="submit" className={btn.secundario} disabled={!titulo.trim()}>Crear plan</button>
      </form>
    </div>
  )
}

function NuevoPaso({ planId, siguiente, onListo }: { planId: string; siguiente: number; onListo: () => void }) {
  const consultorio = useSesion((s) => s.consultorio)
  const [f, setF] = useState({ procedimiento: '', piezas: '', sesion: String(siguiente) })
  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!consultorio || !f.procedimiento.trim()) return
    try {
      await agregarPaso(consultorio.id, { plan_id: planId, orden: siguiente, procedimiento: f.procedimiento.trim(), piezas: piezasDe(f.piezas), sesion_estimada: Number(f.sesion) || siguiente })
      setF({ procedimiento: '', piezas: '', sesion: String(siguiente + 1) }); onListo()
    } catch (err) { toastError(err) }
  }
  return (
    <form onSubmit={enviar} className="mt-3 grid gap-2 sm:grid-cols-[1fr_120px_90px_auto]">
      <label className="sr-only" htmlFor={`pp-${planId}`}>Procedimiento del nuevo paso</label>
      <input id={`pp-${planId}`} className={input} placeholder="Nuevo paso (ej.: Resina oclusal)" value={f.procedimiento} onChange={(e) => setF({ ...f, procedimiento: e.target.value })} />
      <label className="sr-only" htmlFor={`pz-${planId}`}>Piezas</label>
      <input id={`pz-${planId}`} className={input} placeholder="Piezas" value={f.piezas} onChange={(e) => setF({ ...f, piezas: e.target.value })} />
      <label className="sr-only" htmlFor={`ss-${planId}`}>Sesión estimada</label>
      <input id={`ss-${planId}`} className={input} inputMode="numeric" value={f.sesion} onChange={(e) => setF({ ...f, sesion: e.target.value })} />
      <button type="submit" className={btn.secundario} disabled={!f.procedimiento.trim()}><Plus className="size-4" aria-hidden="true" /> Agregar</button>
    </form>
  )
}

function Datos({ p, onGuardado, citas }: { p: Paciente; onGuardado: () => void; citas: import('../types').Cita[] }) {
  const [f, setF] = useState({ celular: p.celular, email: p.email, alergias: p.alergias.join(', '), antecedentes: p.antecedentes.join(', ') })
  const sep = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)
  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (f.celular && !/^9\d{8}$/.test(f.celular)) { toast('El celular tiene 9 dígitos y empieza en 9.', { tipo: 'error' }); return }
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) { toast('Escribe un correo válido o déjalo vacío.', { tipo: 'error' }); return }
    try { await actualizarPaciente(p.id, { celular: f.celular, email: f.email.trim().toLowerCase(), alergias: sep(f.alergias), antecedentes: sep(f.antecedentes) }); toast('Datos actualizados'); onGuardado() } catch (err) { toastError(err) }
  }
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form onSubmit={guardar} className={`${tarjeta} space-y-3 p-4`}>
        <h3 className="text-lg font-bold">Datos y alertas</h3>
        <Campo etiqueta="Celular (WhatsApp)" id="d-cel"><input id="d-cel" inputMode="tel" maxLength={9} className={input} value={f.celular} onChange={(e) => setF({ ...f, celular: e.target.value.replace(/\D/g, '') })} /></Campo>
        <Campo etiqueta="Correo" id="d-email" ayuda="Para los recordatorios automáticos."><input id="d-email" type="email" className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Campo>
        <Campo etiqueta="Alergias" id="d-ale" ayuda="Separadas por coma. Se muestran en rojo en toda la app."><input id="d-ale" className={input} value={f.alergias} onChange={(e) => setF({ ...f, alergias: e.target.value })} /></Campo>
        <Campo etiqueta="Antecedentes" id="d-ant" ayuda="Ej.: Hipertensión, Diabetes tipo 2"><input id="d-ant" className={input} value={f.antecedentes} onChange={(e) => setF({ ...f, antecedentes: e.target.value })} /></Campo>
        <button type="submit" className={btn.primario}>Guardar cambios</button>
      </form>
      <div className="space-y-4">
        <CuentaYBloqueo p={p} onCambio={onGuardado} />
        <div className={`${tarjeta} p-4`}>
          <h3 className="text-lg font-bold">Datos personales</h3>
          <p className="mt-3 flex items-start gap-2 text-sm text-stone-700"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden="true" />
            {p.consentimiento_datos ? `Consentimiento de datos (Ley 29733) registrado${p.consentimiento_at ? ' el ' + fechaCorta(p.consentimiento_at) : ''}.` : 'Sin consentimiento registrado.'}</p>
        </div>
        <div className={`${tarjeta} p-4`}>
          <h3 className="mb-2 text-lg font-bold">Historial de citas</h3>
          <ul className="space-y-2">
            {citas.slice(0, 8).map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{fechaCorta(c.inicio)} · {hora(c.inicio)} · {c.motivo}</span><EstadoBadge estado={c.estado} />
              </li>
            ))}
            {citas.length === 0 && <li className="text-stone-600">Sin citas registradas.</li>}
          </ul>
        </div>
      </div>
    </div>
  )
}

function CuentaYBloqueo({ p, onCambio }: { p: Paciente; onCambio: () => void }) {
  const { datos: tieneCuenta } = useDatos(() => pacienteTieneCuenta(p.id), [p.id])
  const [dialogo, setDialogo] = useState(false)
  const [motivo, setMotivo] = useState('')
  async function cambiar(bloquear: boolean) {
    try {
      await actualizarPaciente(p.id, { bloqueado: bloquear, bloqueado_motivo: bloquear ? motivo.trim() : '', bloqueado_at: bloquear ? new Date().toISOString() : null })
      toast(bloquear ? `${p.nombres.split(' ')[0]} ya no puede pedir citas por la web` : `${p.nombres.split(' ')[0]} puede volver a pedir citas por la web`)
      setDialogo(false); setMotivo(''); onCambio()
    } catch (e) { toastError(e) }
  }
  return (
    <div className={`${tarjeta} p-4`}>
      <h3 className="text-lg font-bold">Cuenta en la web</h3>
      <p className="text-stone-700">{tieneCuenta === null ? 'Revisando…' : tieneCuenta ? `Tiene cuenta${p.email ? ` (${p.email})` : ''}: pide y gestiona sus citas desde la web.` : 'Aún no tiene cuenta. Si la crea con este mismo DNI y celular, se vincula a esta ficha.'}</p>
      {p.bloqueado ? (
        <div className="mt-3 rounded-2xl bg-coral-50 p-3 text-coral-800 ring-1 ring-coral-200">
          <p className="font-semibold">Bloqueado para pedir citas por la web{p.bloqueado_at ? ` desde el ${fechaCorta(p.bloqueado_at)}` : ''}.</p>
          {p.bloqueado_motivo && <p className="text-sm">Motivo: {p.bloqueado_motivo}</p>}
          <button type="button" className={`${btn.secundario} mt-2`} onClick={() => cambiar(false)}>Desbloquear</button>
        </div>
      ) : (
        <button type="button" className={`${btn.fantasma} mt-2 text-coral-700 hover:bg-coral-50`} onClick={() => setDialogo(true)}>Bloquear paciente</button>
      )}
      <Dialogo abierto={dialogo} onCerrar={() => setDialogo(false)} titulo="¿Bloquear a este paciente?">
        <p className="text-stone-700"><b>{p.nombres} {p.apellidos}</b> no podrá pedir, cambiar ni confirmar citas desde la web. Sus citas actuales se mantienen y el consultorio puede seguir agendándole.</p>
        <Campo etiqueta="Motivo (opcional, solo lo ve el consultorio)" id="bl-motivo">
          <input id="bl-motivo" className={input} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej.: no asistió 3 veces sin avisar" />
        </Campo>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="button" className={btn.peligro} onClick={() => cambiar(true)}>Sí, bloquear</button>
          <button type="button" className={btn.secundario} onClick={() => setDialogo(false)}>Cancelar</button>
        </div>
      </Dialogo>
    </div>
  )
}
