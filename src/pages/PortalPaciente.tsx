import { addDays, differenceInCalendarDays, isSameDay, startOfDay } from 'date-fns'
import { motion } from 'framer-motion'
import {
  BellRing, CalendarCheck2, CalendarPlus, CalendarX2, Check, CheckCircle2, Circle, CircleDot, Clock, Download, HeartPulse, Lock,
  LogOut, MapPin, MessageCircle, RefreshCw, ShieldAlert,
} from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { EstadoBadge } from '../components/EstadoCita'
import { Ilustracion } from '../components/Ilustraciones'
import { Logo } from '../components/Logo'
import { Diente, tipoPieza } from '../components/Odontograma'
import { btn, Cargando, Dialogo, tarjeta, Vacio } from '../components/ui'
import {
  cerrarSesion, pacienteCancelar, pacienteConfirmar, pacienteHorarios, pacientePedirCita, pacienteReprogramar, pacienteResumen, pacienteVincular, tipoCuenta,
} from '../data/repository'
import { capitalizar, fechaCorta, fechaISO, fechaLarga, hora, saludo } from '../lib/fechas'
import { useAhora } from '../lib/useAhora'
import { activarAvisos, alCambiarInstalacion, appInstalada, esIOS, estadoAvisos, instalar, puedeInstalar } from '../lib/push'
import { enlaceConsultorio } from '../lib/whatsapp'
import { toast, toastError } from '../store/session'
import { MOTIVOS, type CitaPaciente, type Hallazgo, type ResumenPaciente } from '../types'

const Ctx = createContext<{ r: ResumenPaciente; recargar: () => Promise<void> } | null>(null)
const usePortal = () => useContext(Ctx)!

/** Pendiente = aún no empieza. Una cita cuya hora ya pasó nunca se muestra como "hoy" ni como próxima. */
const pendiente = (c: CitaPaciente, ahora = Date.now()) => new Date(c.inicio).getTime() > ahora && (c.estado === 'por_confirmar' || c.estado === 'confirmada')

/** Guardia + datos del portal: requiere cuenta de paciente con correo verificado. */
export function PortalPaciente() {
  const loc = useLocation()
  const navigate = useNavigate()
  const [estado, setEstado] = useState<'cargando' | 'sin_sesion' | 'personal' | 'demo' | 'error' | 'listo'>('cargando')
  const [error, setError] = useState('')
  const [r, setR] = useState<ResumenPaciente | null>(null)

  const recargar = useCallback(async () => { setR(await pacienteResumen()) }, [])
  useEffect(() => {
    (async () => {
      const { tipo } = await tipoCuenta()
      if (!tipo) { setEstado('sin_sesion'); return }
      if (tipo === 'personal') { setEstado('personal'); return }
      if (tipo === 'demo') { setEstado('demo'); return }
      try {
        await pacienteVincular()
        await recargar()
        setEstado('listo')
      } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos abrir tu portal.'); setEstado('error') }
    })()
  }, [recargar])

  if (estado === 'cargando') return <MarcoPortal><Cargando texto="Abriendo tu portal…" /></MarcoPortal>
  if (estado === 'sin_sesion') return <Navigate to={`/ingresar?volver=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  if (estado === 'personal') return <Navigate to="/app/hoy" replace />
  if (estado !== 'listo' || !r) return (
    <MarcoPortal>
      <Vacio icono={<Ilustracion nombre="error" />} titulo="No pudimos abrir tu portal" texto={estado === 'demo' ? 'Estás en el modo demostración del consultorio. Sal de la demo para usar tu cuenta de paciente.' : error}>
        <button type="button" className={`${btn.secundario} mt-2`} onClick={async () => { await cerrarSesion(); navigate('/ingresar') }}>Cerrar sesión</button>
      </Vacio>
    </MarcoPortal>
  )

  return (
    <Ctx.Provider value={{ r, recargar }}>
      <MarcoPortal nombre={r.paciente.nombres.split(' ')[0]}>
        {r.paciente.bloqueado && (
          <p role="note" className="mb-4 flex items-start gap-3 rounded-2xl bg-coral-50 p-4 text-coral-800 ring-1 ring-coral-200">
            <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span>Por ahora no puedes pedir ni cambiar citas por la web. Escríbenos o llámanos para ayudarte.</span>
          </p>
        )}
        <nav aria-label="Mi portal" className="mb-6 flex max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-[var(--shadow-soft)] sm:w-max">
          {[['/portal', 'Mis citas', CalendarCheck2], ['/portal/pedir', 'Pedir cita', CalendarPlus], ['/portal/salud', 'Mi salud', HeartPulse]].map(([to, t, I]) => {
            const Icono = I as typeof Clock
            return (
              <NavLink key={to as string} to={to as string} end className={({ isActive }) =>
                `relative inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full px-4 font-semibold sm:px-5 ${isActive ? 'text-white' : 'text-stone-600 hover:text-tinta'}`}>
                {({ isActive }) => (<>
                  {isActive && <motion.span layoutId="tab-portal" className="absolute inset-0 rounded-full bg-bio-900" />}
                  <Icono className="relative hidden size-5 sm:block" aria-hidden="true" /><span className="relative">{t as string}</span>
                </>)}
              </NavLink>
            )
          })}
        </nav>
        <Outlet />
      </MarcoPortal>
    </Ctx.Provider>
  )
}

function MarcoPortal({ children, nombre }: { children: React.ReactNode; nombre?: string }) {
  const navigate = useNavigate()
  return (
    <div className="min-h-dvh bg-lienzo">
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link to="/"><Logo alto={44} /></Link>
        <button type="button" className={btn.fantasma} onClick={async () => { await cerrarSesion(); toast('Cerraste sesión'); navigate('/') }}>
          <LogOut className="size-4" aria-hidden="true" /> Salir
        </button>
      </header>
      <main className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
        {nombre && <h1 className="mb-4 text-3xl font-semibold tracking-tight sm:text-4xl">{saludo()}, {nombre}</h1>}
        {children}
      </main>
    </div>
  )
}

// ------------------------------------------------------------ Mis citas ----
export function MisCitas() {
  const { r, recargar } = usePortal()
  const ahora = useAhora()
  const futuras = r.citas.filter((c) => pendiente(c, ahora)).sort((a, b) => a.inicio.localeCompare(b.inicio))
  const proxima = futuras[0]
  const pasadas = r.citas.filter((c) => !pendiente(c, ahora)).sort((a, b) => b.inicio.localeCompare(a.inicio))
  const [cambiar, setCambiar] = useState(false)
  const [cancelar, setCancelar] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const quedan = Math.max(0, 2 - r.cancelaciones_mes)

  async function accion(f: () => Promise<void>, ok: string) {
    setTrabajando(true)
    try { await f(); await recargar(); toast(ok) } catch (e) { toastError(e) } finally { setTrabajando(false) }
  }

  return (
    <div className="space-y-6">
      {proxima ? (
        <section aria-labelledby="prox-t" className="overflow-hidden rounded-[28px] bg-white shadow-[var(--shadow-soft)]">
          <div className="bg-bio-800 p-6 text-white">
            <h2 id="prox-t" className="font-sans text-base font-semibold text-bio-100">
              {(() => { const d = differenceInCalendarDays(new Date(proxima.inicio), ahora); return d === 0 ? 'Tu cita es hoy' : d === 1 ? 'Tu cita es mañana' : `Tu próxima cita · faltan ${d} días` })()}
            </h2>
            <p className="mt-1 font-display text-3xl leading-tight font-semibold text-white sm:text-4xl">{capitalizar(fechaLarga(proxima.inicio))}</p>
            <p className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold"><Clock className="size-6" aria-hidden="true" /> {hora(proxima.inicio)}</p>
          </div>
          <div className="space-y-3 p-6">
            <p className="flex flex-wrap items-center gap-2"><b>{proxima.motivo}</b><EstadoBadge estado={proxima.estado} /></p>
            {proxima.estado === 'por_confirmar' && <p className="text-sm text-stone-700">Confírmala para que el consultorio sepa que vendrás.</p>}
            <p className="flex items-start gap-2 text-stone-700"><MapPin className="mt-0.5 size-5 shrink-0 text-bio-700" aria-hidden="true" /> {[r.consultorio.direccion, r.consultorio.ciudad].filter(Boolean).join(', ')}</p>
            <div className="grid gap-2 pt-2 sm:grid-cols-3">
              {proxima.estado === 'por_confirmar' && (
                <button type="button" className={btn.primario} disabled={trabajando} onClick={() => accion(() => pacienteConfirmar(proxima.id), 'Listo: confirmaste tu asistencia')}>
                  <CheckCircle2 className="size-5" aria-hidden="true" /> Confirmar asistencia
                </button>
              )}
              <button type="button" className={btn.secundario} disabled={r.paciente.bloqueado} onClick={() => setCambiar(true)}><RefreshCw className="size-5" aria-hidden="true" /> Cambiar horario</button>
              <button type="button" className={`${btn.secundario} text-coral-700`} onClick={() => setCancelar(true)}><CalendarX2 className="size-5" aria-hidden="true" /> Cancelar cita</button>
            </div>
          </div>
        </section>
      ) : (
        <Vacio icono={<Ilustracion nombre="agenda" />} titulo="No tienes citas pendientes" texto="Elige un horario libre y te esperamos.">
          {!r.paciente.bloqueado && <Link to="/portal/pedir" className={`${btn.menta} mt-2`}><CalendarPlus className="size-5" aria-hidden="true" /> Pedir cita</Link>}
        </Vacio>
      )}

      <Avisos />

      {pasadas.length > 0 && (
        <section aria-labelledby="hist-t">
          <h2 id="hist-t" className="mb-3 text-xl font-semibold">Citas anteriores</h2>
          <ul className="space-y-2">
            {pasadas.slice(0, 10).map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-white px-4 py-3 shadow-[var(--shadow-soft)]">
                <span><b className="font-semibold">{capitalizar(fechaCorta(c.inicio))} · {hora(c.inicio)}</b><span className="block text-sm text-stone-600">{c.motivo}</span></span>
                {c.estado === 'por_confirmar' || c.estado === 'confirmada'
                  ? <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-stone-100 px-3 text-sm font-semibold text-stone-700"><Clock className="size-4" aria-hidden="true" /> Ya pasó</span>
                  : <EstadoBadge estado={c.estado} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {proxima && (
        <>
          <Dialogo abierto={cambiar} onCerrar={() => setCambiar(false)} titulo="Cambiar horario">
            <ElegirHorario excluir={proxima.id} textoBoton="Cambiar a este horario"
              onElegido={(ini) => accion(() => pacienteReprogramar(proxima.id, ini), `Tu cita ahora es el ${fechaLarga(ini)} a las ${hora(ini)}`).then(() => setCambiar(false))} />
          </Dialogo>
          <Dialogo abierto={cancelar} onCerrar={() => setCancelar(false)} titulo="¿Cancelar tu cita?">
            <p className="text-stone-700">Tu cita del <b>{fechaLarga(proxima.inicio)} a las {hora(proxima.inicio)}</b> se cancelará y el horario quedará libre para otra persona.</p>
            <p className={`mt-3 rounded-2xl p-3 text-sm ${quedan ? 'bg-sol-100 text-tinta' : 'bg-coral-50 text-coral-800'}`}>
              {quedan ? `Puedes cancelar hasta 2 citas por mes. Te ${quedan === 1 ? 'queda 1 cancelación' : 'quedan 2 cancelaciones'} este mes.` : 'Ya usaste tus 2 cancelaciones de este mes. Para cancelar, comunícate con el consultorio.'}
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {quedan > 0 && <button type="button" className={btn.peligro} disabled={trabajando} onClick={() => accion(() => pacienteCancelar(proxima.id), 'Cancelaste tu cita').then(() => setCancelar(false))}>Sí, cancelar cita</button>}
              <button type="button" className={btn.secundario} onClick={() => setCancelar(false)}>No, mantenerla</button>
              {!quedan && <a className={btn.whatsapp} target="_blank" rel="noopener" href={enlaceConsultorio(r.consultorio.whatsapp, `Hola, necesito cancelar mi cita del ${fechaLarga(proxima.inicio)} a las ${hora(proxima.inicio)}.`)}><MessageCircle className="size-5" aria-hidden="true" /> Escribir al consultorio</a>}
            </div>
          </Dialogo>
        </>
      )}
    </div>
  )
}

/** Días hábiles y horarios libres reales; los ocupados no aparecen (prevención de errores). */
function ElegirHorario({ excluir, textoBoton, inicial, onElegido }: { excluir?: string; textoBoton: string; inicial?: string; onElegido: (iso: string) => void }) {
  const { r } = usePortal()
  const ahora = useAhora()
  const hoy = startOfDay(new Date(ahora))
  const dias = Array.from({ length: 21 }, (_, i) => addDays(hoy, i)).filter((d) => r.consultorio.horario.dias.includes(((d.getDay() + 6) % 7) + 1)).slice(0, 14)
  const [dia, setDia] = useState(() => (inicial ? startOfDay(new Date(inicial)) : dias[0]))
  const [libres, setLibres] = useState<string[] | null>(null)
  const [sel, setSel] = useState<string | null>(inicial ?? null)
  // Mientras el paciente no elija un día, se salta solo al primer día que tenga horarios libres.
  const [auto, setAuto] = useState(!inicial)

  useEffect(() => {
    setLibres(null)
    pacienteHorarios(fechaISO(dia), excluir).then((l) => {
      const idx = dias.findIndex((d) => isSameDay(d, dia))
      if (auto && l.length === 0 && idx >= 0 && idx < dias.length - 1) { setDia(dias[idx + 1]); return }
      setLibres(l)
      if (sel && !l.includes(sel)) setSel(null)
    }).catch((e) => { toastError(e); setLibres([]) })
  }, [dia, excluir]) // eslint-disable-line react-hooks/exhaustive-deps

  // Los horarios que pasan mientras la pantalla está abierta desaparecen solos (la base también los rechaza).
  const vigentes = libres?.filter((h) => new Date(h).getTime() > ahora) ?? null
  useEffect(() => { if (sel && new Date(sel).getTime() <= ahora) setSel(null) }, [ahora, sel])

  return (
    <div className="space-y-4">
      <div>
        <p id="dia-l" className="mb-2 font-semibold">Día</p>
        <div role="group" aria-labelledby="dia-l" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {dias.map((d) => {
            const s = isSameDay(d, dia)
            return (
              <button key={d.toISOString()} type="button" aria-pressed={s} onClick={() => { setAuto(false); setDia(d) }}
                className={`flex min-h-16 min-w-16 shrink-0 flex-col items-center justify-center rounded-2xl border text-sm ${s ? 'border-bio-900 bg-bio-900 text-white' : 'border-bio-100 bg-white'}`}>
                <span className="capitalize">{fechaCorta(d).split(' ')[0]}</span><span className="font-display text-lg font-semibold">{d.getDate()}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <p id="hora-l" className="mb-2 font-semibold">Hora · {capitalizar(fechaLarga(dia))}</p>
        {vigentes === null ? <Cargando texto="Buscando horarios libres…" filas={2} /> : vigentes.length === 0 ? (
          <p className="rounded-2xl bg-lienzo p-4 text-stone-700">{isSameDay(dia, hoy) ? 'Ya no quedan horarios libres hoy. Prueba con otro día.' : 'No quedan horarios libres ese día. Prueba con otro.'}</p>
        ) : (
          <div role="group" aria-labelledby="hora-l" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {vigentes.map((h) => (
              <button key={h} type="button" aria-pressed={sel === h} onClick={() => setSel(h)}
                className={`min-h-12 rounded-2xl border-2 font-semibold ${sel === h ? 'border-bio-900 bg-bio-900 text-white' : 'border-dashed border-bio-300 bg-white text-bio-800 hover:bg-bio-50'}`}>
                {hora(h)}
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-600"><Lock className="size-3.5" aria-hidden="true" /> Solo ves los horarios libres: no hay forma de cruzarte con otra cita.</p>
      </div>
      <button type="button" className={`${btn.primario} w-full`} disabled={!sel} onClick={() => sel && onElegido(sel)}>
        <Check className="size-5" aria-hidden="true" /> {sel ? `${textoBoton}: ${fechaCorta(sel)}, ${hora(sel)}` : 'Elige una hora libre'}
      </button>
    </div>
  )
}

// ------------------------------------------------------------ Pedir cita ----
export function PedirCita() {
  const { r, recargar } = usePortal()
  const [params] = useSearchParams()
  // Un horario elegido en la portada que ya pasó se ignora: se empieza por el primer horario libre.
  const pedido = params.get('inicio')
  const inicial = pedido && new Date(pedido).getTime() > Date.now() ? pedido : undefined
  const [motivo, setMotivo] = useState('')
  const [elegido, setElegido] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [listo, setListo] = useState<string | null>(null)
  const yaTiene = r.citas.find((c) => pendiente(c))

  async function pedir() {
    if (!elegido || !motivo) return
    setEnviando(true)
    try { await pacientePedirCita(elegido, motivo); await recargar(); setListo(elegido) } catch (e) { toastError(e); setElegido(null) } finally { setEnviando(false) }
  }

  if (listo) return (
    <motion.section initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className={`${tarjeta} flex flex-col items-center p-8 text-center`} role="status">
      <Ilustracion nombre="alDia" size={110} />
      <h2 className="mt-2 text-3xl font-semibold">¡Cita pedida!</h2>
      <p className="mt-2 text-stone-700"><b>{capitalizar(fechaLarga(listo))} a las {hora(listo)}</b> · {motivo}</p>
      <p className="mt-2 max-w-md text-stone-700">Quedó <b>por confirmar</b>. Te enviaremos un recordatorio un día antes y la mañana de tu cita para que confirmes con un toque.</p>
      <Link to="/portal" className={`${btn.primario} mt-5`}>Ver mis citas</Link>
    </motion.section>
  )
  if (r.paciente.bloqueado) return <Vacio icono={<Ilustracion nombre="error" />} titulo="No puedes pedir citas por la web" texto="Comunícate con el consultorio para ayudarte." />
  if (yaTiene) return (
    <Vacio icono={<Ilustracion nombre="agenda" />} titulo="Ya tienes una cita pendiente" texto={`Tu cita es el ${fechaLarga(yaTiene.inicio)} a las ${hora(yaTiene.inicio)}. Puedes cambiarla o cancelarla en "Mis citas".`}>
      <Link to="/portal" className={`${btn.primario} mt-2`}>Ir a mis citas</Link>
    </Vacio>
  )

  return (
    <div className="space-y-6">
      <section aria-labelledby="mot-t" className={`${tarjeta} p-6`}>
        <h2 id="mot-t" className="text-xl font-semibold">1. ¿Por qué vienes?</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {MOTIVOS.map((m) => (
            <button key={m} type="button" aria-pressed={motivo === m} onClick={() => setMotivo(m)}
              className={`min-h-12 rounded-full border px-5 font-medium ${motivo === m ? 'border-bio-900 bg-bio-900 text-white' : 'border-bio-100 bg-white hover:border-bio-500'}`}>{m}</button>
          ))}
        </div>
        <p className="mt-2 text-sm text-stone-600">Si no sabes cuál elegir, escoge “Evaluación”.</p>
      </section>
      <section aria-labelledby="hor-t" className={`${tarjeta} p-6 ${motivo ? '' : 'opacity-60'}`}>
        <h2 id="hor-t" className="mb-3 text-xl font-semibold">2. Elige día y hora</h2>
        {motivo ? <ElegirHorario textoBoton="Revisar" inicial={inicial} onElegido={setElegido} /> : <p className="text-stone-700">Primero elige el motivo.</p>}
      </section>
      <Dialogo abierto={!!elegido} onCerrar={() => setElegido(null)} titulo="Revisa y confirma">
        {elegido && (<>
          <dl className="space-y-2 rounded-2xl bg-lienzo p-4">
            <div><dt className="text-sm text-stone-600">Fecha y hora</dt><dd className="font-display text-xl font-semibold">{capitalizar(fechaLarga(elegido))} · {hora(elegido)}</dd></div>
            <div><dt className="text-sm text-stone-600">Motivo</dt><dd className="font-semibold">{motivo}</dd></div>
            <div><dt className="text-sm text-stone-600">Lugar</dt><dd>{[r.consultorio.direccion, r.consultorio.ciudad].filter(Boolean).join(', ')}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-stone-700">Tu cita quedará <b>por confirmar</b>. Solo puedes tener una cita pendiente a la vez.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="button" className={btn.primario} disabled={enviando} onClick={pedir}><CalendarPlus className="size-5" aria-hidden="true" /> {enviando ? 'Pidiendo…' : 'Pedir esta cita'}</button>
            <button type="button" className={btn.secundario} onClick={() => setElegido(null)}>Elegir otro horario</button>
          </div>
        </>)}
      </Dialogo>
    </div>
  )
}

// ------------------------------------------------------------- Mi salud ----
const NOMBRE_PIEZA = { incisivo: 'diente de adelante', canino: 'colmillo', premolar: 'premolar', molar: 'muela' }
const lado = (n: number) => { const c = Math.floor(n / 10); return `${c <= 2 ? 'de arriba' : 'de abajo'}, lado ${c === 1 || c === 4 ? 'derecho' : 'izquierdo'}` }
const CARA = { oclusal: 'la parte de arriba', vestibular: 'el lado de afuera', lingual: 'el lado de adentro', mesial: 'el costado de adelante', distal: 'el costado de atrás' }
function explicar(h: Pick<Hallazgo, 'tipo' | 'cara' | 'estado'>) {
  const hecho = h.estado === 'realizado'
  switch (h.tipo) {
    case 'caries': return `Caries (una picadura)${h.cara ? ` en ${CARA[h.cara]}` : ''}. Hay que curarla.`
    case 'restauracion': return `Curación ya hecha${h.cara ? ` en ${CARA[h.cara]}` : ''}.`
    case 'ausente': return 'Esta pieza ya no está.'
    case 'extraccion': return 'Se recomienda sacar esta pieza.'
    case 'corona': return hecho ? 'Tiene una funda (corona).' : 'Necesita una funda (corona).'
    case 'endodoncia': return hecho ? 'Ya tiene tratamiento de conducto.' : 'Necesita tratamiento de conducto (limpiar el interior del diente).'
    case 'sellante': return hecho ? 'Tiene un sellante que la protege de las caries.' : 'Se le pondrá un sellante protector.'
  }
}
function simple(proc: string) {
  const p = proc.toLowerCase()
  if (p.includes('conduct') || p.includes('endodon')) return 'Tratamiento de conducto (limpiar el interior del diente)'
  if (p.includes('resina') || p.includes('curaci')) return 'Curación con resina (relleno del color del diente)'
  if (p.includes('extrac') || p.includes('exodon')) return 'Sacar la pieza dental'
  if (p.includes('corona')) return 'Colocar una funda (corona)'
  if (p.includes('limpieza') || p.includes('profilaxis')) return 'Limpieza dental'
  if (p.includes('impresi') || p.includes('tallado')) return 'Preparar el diente y tomar el molde'
  return proc
}
const INDICACIONES = [
  { t: 'Después de una extracción', items: ['Muerde la gasa por 30 a 45 minutos.', 'No escupas, no uses sorbete ni fumes por 24 horas.', 'Come alimentos blandos y fríos el primer día.', 'Aplica frío por fuera de la cara a intervalos de 15 minutos.', 'Toma solo los medicamentos que te indicó el doctor.'] },
  { t: 'Después de una endodoncia', items: ['Es normal sentir molestia leve unos días.', 'Evita masticar fuerte con ese lado hasta tu restauración definitiva.', 'Si te colocaron una curación temporal, cuida que no se caiga.', 'Cepíllate con normalidad y con suavidad en esa zona.'] },
  { t: 'Después de una limpieza', items: ['Puedes sentir sensibilidad al frío por uno o dos días.', 'Evita café, té y bebidas oscuras por unas horas.', 'Cepíllate tres veces al día y usa hilo dental.'] },
]

export function MiSalud() {
  const { r } = usePortal()
  const piezas = [...new Set(r.hallazgos.map((h) => h.pieza))].sort((a, b) => a - b)
  const hechos = r.pasos.filter((p) => p.estado === 'hecho').length
  const alertas = [...r.paciente.alergias.map((a) => `Alergia: ${a}`), ...r.paciente.antecedentes]
  return (
    <div className="space-y-6">
      {alertas.length > 0 && (
        <p role="note" className="rounded-2xl bg-coral-50 p-4 text-coral-800 ring-1 ring-coral-200"><b>Datos importantes en tu ficha:</b> {alertas.join(' · ')}. Si algo cambió, avísale al doctor.</p>
      )}
      <section aria-labelledby="odo-t" className={`${tarjeta} p-6`}>
        <h2 id="odo-t" className="text-xl font-semibold">Tus dientes</h2>
        <p className="mt-1 text-sm text-stone-600">Lo que el doctor anotó en tu última revisión. <span className="font-semibold text-coral-700">Rojo: pendiente</span> · <span className="font-semibold text-blue-700">Azul: ya hecho</span>.</p>
        {piezas.length === 0 ? <p className="mt-4 text-stone-700">No hay hallazgos anotados en tu odontograma.</p> : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {piezas.map((n) => {
              const hs = r.hallazgos.filter((h) => h.pieza === n)
              return (
                <li key={n} className="flex items-center gap-4 rounded-[20px] bg-lienzo p-3">
                  <Diente n={n} hs={hs as Hallazgo[]} ancho={30} />
                  <div className="min-w-0">
                    <p className="font-semibold first-letter:uppercase">{NOMBRE_PIEZA[tipoPieza(n)]} {lado(n)} <span className="text-sm font-normal text-stone-600">(pieza {n})</span></p>
                    <ul className="text-sm text-stone-700">{hs.map((h, i) => <li key={i}>{explicar(h)}</li>)}</ul>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <section aria-labelledby="plan-t" className={`${tarjeta} p-6`}>
        <h2 id="plan-t" className="text-xl font-semibold">Tu tratamiento</h2>
        {r.pasos.length === 0 ? <p className="mt-2 text-stone-700">Cuando el doctor arme tu plan, verás aquí cada paso.</p> : (<>
          <p className="mt-1 text-stone-700">Llevas {hechos} de {r.pasos.length} pasos.</p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-bio-50" role="progressbar" aria-valuenow={hechos} aria-valuemin={0} aria-valuemax={r.pasos.length} aria-label="Avance de tu tratamiento">
            <motion.div className="h-full rounded-full bg-bio-600" initial={{ width: 0 }} animate={{ width: `${(hechos / r.pasos.length) * 100}%` }} />
          </div>
          <ol className="mt-4 space-y-3">
            {r.pasos.map((p, i) => {
              const I = p.estado === 'hecho' ? CheckCircle2 : p.estado === 'en_curso' ? CircleDot : Circle
              return (
                <li key={i} className="flex items-start gap-3">
                  <I className={`mt-0.5 size-5 shrink-0 ${p.estado === 'hecho' ? 'text-bio-700' : p.estado === 'en_curso' ? 'text-amber-700' : 'text-stone-500'}`} aria-hidden="true" />
                  <div><p className="font-semibold">{simple(p.procedimiento)}</p>
                    <p className="text-sm text-stone-600">{p.estado === 'hecho' ? 'Hecho' : p.estado === 'en_curso' ? 'En curso' : 'Pendiente'}{p.piezas.length ? ` · pieza ${p.piezas.join(', ')}` : ''}</p></div>
                </li>
              )
            })}
          </ol>
        </>)}
      </section>
      <section aria-labelledby="ind-t" className="space-y-3">
        <h2 id="ind-t" className="text-xl font-semibold">Indicaciones</h2>
        {INDICACIONES.map((s) => (
          <details key={s.t} className={`${tarjeta} p-4`}>
            <summary className="flex min-h-11 cursor-pointer items-center font-display text-lg font-semibold">{s.t}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-stone-700">{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
          </details>
        ))}
        <p className="rounded-2xl bg-bio-50 p-4 text-bio-900">Estas indicaciones son generales. Ante cualquier molestia, comunícate con el consultorio.</p>
      </section>
    </div>
  )
}

// ---------------------------------------------- Avisos e instalación ----
function Avisos() {
  const [estado, setEstado] = useState<'activos' | 'bloqueados' | 'inactivos' | 'no_disponible' | null>(null)
  const [instalable, setInstalable] = useState(puedeInstalar())
  useEffect(() => { estadoAvisos().then(setEstado).catch(() => setEstado('no_disponible')) }, [])
  useEffect(() => alCambiarInstalacion(() => setInstalable(puedeInstalar())), [])
  const instalada = appInstalada()
  if (estado === null || (estado === 'activos' && (instalada || !instalable))) return null
  return (
    <section aria-labelledby="av-t" className="rounded-[24px] bg-bio-50 p-5 ring-1 ring-bio-100">
      <h2 id="av-t" className="flex items-center gap-2 text-lg font-semibold"><BellRing className="size-5 text-bio-700" aria-hidden="true" /> Recibe tus recordatorios en el celular</h2>
      <p className="mt-1 text-stone-700">Te avisamos un día antes y la mañana de tu cita. Puedes responder “Asistiré” o “No podré ir” desde la notificación.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        {!instalada && instalable && (
          <button type="button" className={btn.primario} onClick={() => instalar().then((ok) => ok && toast('¡App instalada!'))}><Download className="size-5" aria-hidden="true" /> Instalar la app</button>
        )}
        {estado === 'inactivos' && (
          <button type="button" className={btn.secundario} onClick={() => activarAvisos().then((e) => { setEstado(e); toast(e === 'activos' ? 'Avisos activados en este celular' : e === 'bloqueados' ? 'Los avisos están bloqueados en tu navegador' : 'Tu navegador no admite avisos', { tipo: e === 'activos' ? 'ok' : 'error' }) }).catch(toastError)}>
            <BellRing className="size-5" aria-hidden="true" /> Activar avisos
          </button>
        )}
      </div>
      {estado === 'activos' && <p className="mt-2 text-sm font-semibold text-bio-800">Los avisos ya están activos en este celular.</p>}
      {estado === 'bloqueados' && <p className="mt-2 text-sm text-stone-700">Los avisos están bloqueados. Actívalos en la configuración del navegador (ícono del candado junto a la dirección → Notificaciones).</p>}
      {(estado === 'no_disponible' || (esIOS() && !instalada)) && <p className="mt-2 text-sm text-stone-700">En iPhone: toca Compartir y luego “Agregar a inicio”. Desde la app instalada podrás activar los avisos. Igual te llegarán por correo.</p>}
    </section>
  )
}
