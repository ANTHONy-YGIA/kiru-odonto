import { addDays, differenceInCalendarDays, isSameDay, startOfDay } from 'date-fns'
import { CalendarDays, CheckCircle2, Circle, CircleDot, Clock, Loader2, MapPin, MessageCircle, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EstadoBadge } from '../components/EstadoCita'
import { Logo } from '../components/Logo'
import { btn, Cargando, tarjeta, Vacio } from '../components/ui'
import { portalCita, portalConfirmar, portalHorarios, portalReprogramar } from '../data/repository'
import { capitalizar, fechaCorta, fechaISO, fechaLarga, hora } from '../lib/fechas'
import { enlaceWhatsApp } from '../lib/whatsapp'
import { toast, toastError } from '../store/session'
import type { PortalDatos } from '../types'

// Lenguaje simple, sin jerga, para el paciente.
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

export function Portal() {
  const { token = '' } = useParams()
  const [datos, setDatos] = useState<PortalDatos | null | undefined>(undefined)
  const [tab, setTab] = useState<'cita' | 'tratamiento' | 'indicaciones'>('cita')
  const [reprogramar, setReprogramar] = useState(false)
  const [dia, setDia] = useState(addDays(startOfDay(new Date()), 1))
  const [horarios, setHorarios] = useState<string[] | null>(null)
  const [trabajando, setTrabajando] = useState(false)

  const cargar = useCallback(() => { portalCita(token).then(setDatos).catch(() => setDatos(null)) }, [token])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => {
    if (!reprogramar) return
    setHorarios(null)
    portalHorarios(token, fechaISO(dia)).then(setHorarios).catch((e) => { toastError(e); setHorarios([]) })
  }, [reprogramar, dia, token])

  if (datos === undefined) return <Cargando texto="Buscando tu cita…" />
  if (datos === null) return (
    <main className="mx-auto max-w-md px-5 py-10">
      <Logo />
      <div className="mt-8"><Vacio icono={<CalendarDays className="size-6" />} titulo="No encontramos esta cita" texto="El enlace puede estar incompleto o la cita ya no existe. Escribe al consultorio para que te envíen uno nuevo.">
        <Link to="/acceso?rol=paciente" className={`${btn.secundario} mt-2`}>Entrar con DNI y código</Link>
      </Vacio></div>
    </main>
  )

  const { cita, consultorio, paciente, pasos } = datos
  const inicio = new Date(cita.inicio)
  const dias = differenceInCalendarDays(inicio, new Date())
  const futura = inicio.getTime() > Date.now()
  const activa = futura && (cita.estado === 'por_confirmar' || cita.estado === 'confirmada')
  const cuenta = !futura ? 'Esta cita ya pasó' : dias === 0 ? 'Es hoy' : dias === 1 ? 'Es mañana' : `Faltan ${dias} días`
  const wa = (texto: string) => window.open(enlaceWhatsApp(consultorio.whatsapp, texto, !consultorio.whatsapp), '_blank', 'noopener')

  async function confirmar() {
    setTrabajando(true)
    try {
      // WhatsApp se abre dentro del gesto del usuario para que el navegador no lo bloquee.
      wa(`Hola, soy ${paciente.nombres}. Confirmo mi cita del ${fechaLarga(inicio)} a las ${hora(inicio)}. Gracias.`)
      await portalConfirmar(token)
      toast('¡Listo! Tu asistencia quedó confirmada.')
      cargar()
    } catch (e) { toastError(e) } finally { setTrabajando(false) }
  }

  async function elegir(nuevo: string) {
    setTrabajando(true)
    try {
      const n = new Date(nuevo)
      wa(`Hola, soy ${paciente.nombres}. Solicito cambiar mi cita del ${fechaLarga(inicio)} a las ${hora(inicio)} al ${fechaLarga(n)} a las ${hora(n)}. Gracias.`)
      await portalReprogramar(token, nuevo)
      toast(`Tu cita ahora es el ${fechaLarga(n)} a las ${hora(n)}`)
      setReprogramar(false)
      cargar()
    } catch (e) { toastError(e); portalHorarios(token, fechaISO(dia)).then(setHorarios).catch(() => {}) } finally { setTrabajando(false) }
  }

  const hechos = pasos.filter((p) => p.estado === 'hecho').length

  return (
    <div className="min-h-dvh bg-stone-50">
      <div className="awayu" aria-hidden="true" />
      <main className="mx-auto max-w-lg px-5 pt-5 pb-12">
        <header className="flex items-center justify-between">
          <Logo />
        </header>
        <p className="mt-6 text-stone-600">{consultorio.nombre}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Hola, {paciente.nombres.split(' ')[0]}</h1>

        <div role="tablist" aria-label="Mi portal" className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-stone-200/70 p-1">
          {([['cita', 'Mi cita'], ['tratamiento', 'Mi tratamiento'], ['indicaciones', 'Indicaciones']] as const).map(([v, t]) => (
            <button key={v} role="tab" type="button" id={`pt-${v}`} aria-selected={tab === v} aria-controls={`pp-${v}`} onClick={() => setTab(v)}
              className={`min-h-12 rounded-xl text-sm font-semibold ${tab === v ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-700'}`}>{t}</button>
          ))}
        </div>

        <section role="tabpanel" id={`pp-${tab}`} aria-labelledby={`pt-${tab}`} className="mt-5">
          {tab === 'cita' && (
            <div className="space-y-4">
              <article className="overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-soft)] ring-1 ring-stone-200">
                <div className="bg-brand-800 p-5 text-white">
                  <p className="text-brand-100">{cuenta}</p>
                  <p className="font-display text-3xl leading-tight font-extrabold">{capitalizar(fechaLarga(inicio))}</p>
                  <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold"><Clock className="size-6" aria-hidden="true" /> {hora(inicio)}</p>
                </div>
                <div className="space-y-2 p-5">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{cita.motivo}</span><EstadoBadge estado={cita.estado} /></div>
                  <p className="flex items-start gap-2 text-stone-700"><MapPin className="mt-0.5 size-5 shrink-0 text-brand-700" aria-hidden="true" /> {consultorio.direccion}{consultorio.ciudad ? `, ${consultorio.ciudad}` : ''}</p>
                </div>
              </article>

              {activa && !reprogramar && (
                <div className="grid gap-2">
                  {cita.estado !== 'confirmada' ? (
                    <button type="button" className={`${btn.primario} text-lg`} disabled={trabajando} onClick={confirmar}>
                      {trabajando ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="size-5" aria-hidden="true" />} Confirmar asistencia
                    </button>
                  ) : <p className="rounded-xl bg-emerald-50 p-3 text-center font-semibold text-emerald-900">Tu asistencia está confirmada. ¡Te esperamos!</p>}
                  <button type="button" className={btn.secundario} onClick={() => setReprogramar(true)}><RefreshCw className="size-5" aria-hidden="true" /> Necesito reprogramar</button>
                </div>
              )}

              {reprogramar && (
                <div className={`${tarjeta} space-y-3 p-4`}>
                  <p className="font-display text-lg font-bold">Elige un nuevo día y hora</p>
                  <div role="group" aria-label="Día" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                    {Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date()), i)).filter((d) => d.getDay() !== 0).map((d) => (
                      <button key={d.toISOString()} type="button" aria-pressed={isSameDay(d, dia)} onClick={() => setDia(d)}
                        className={`flex min-h-16 min-w-16 shrink-0 flex-col items-center justify-center rounded-2xl border text-sm ${isSameDay(d, dia) ? 'border-brand-700 bg-brand-700 text-white' : 'border-stone-300 bg-white'}`}>
                        <span className="capitalize">{fechaCorta(d).split(' ')[0]}</span><span className="font-display text-lg font-bold">{d.getDate()}</span>
                      </button>
                    ))}
                  </div>
                  {horarios === null ? <Cargando texto="Buscando horarios libres…" /> : horarios.length === 0 ? (
                    <p className="text-stone-700">No hay horarios libres ese día. Prueba con otro.</p>
                  ) : (
                    <div role="group" aria-label="Horarios libres" className="grid grid-cols-4 gap-2">
                      {horarios.map((h) => (
                        <button key={h} type="button" disabled={trabajando} onClick={() => elegir(h)} aria-label={`Cambiar a las ${hora(h)}`}
                          className="min-h-12 rounded-xl border border-dashed border-brand-600 font-semibold text-brand-800 hover:bg-brand-50">{hora(h)}</button>
                      ))}
                    </div>
                  )}
                  <button type="button" className={`${btn.fantasma} w-full`} onClick={() => setReprogramar(false)}>Mantener mi cita</button>
                </div>
              )}

              <p className="flex items-start gap-2 text-sm text-stone-600">
                <MessageCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Tu respuesta se guarda al instante en la agenda del consultorio. También se abre WhatsApp con un mensaje listo para que el consultorio lo vea: solo tienes que enviarlo.
              </p>
            </div>
          )}

          {tab === 'tratamiento' && (
            pasos.length === 0 ? <Vacio icono={<Circle className="size-6" />} titulo="Sin tratamiento en curso" texto="Cuando el doctor arme tu plan, verás aquí cada paso." /> : (
              <div className={`${tarjeta} p-5`}>
                <p className="font-display text-lg font-bold">Llevas {hechos} de {pasos.length} pasos</p>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={hechos} aria-valuemin={0} aria-valuemax={pasos.length} aria-label="Avance del tratamiento">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${(hechos / pasos.length) * 100}%` }} />
                </div>
                <ol className="mt-4 space-y-3">
                  {pasos.map((p, i) => {
                    const I = p.estado === 'hecho' ? CheckCircle2 : p.estado === 'en_curso' ? CircleDot : Circle
                    return (
                      <li key={i} className="flex items-start gap-3">
                        <I className={`mt-0.5 size-5 shrink-0 ${p.estado === 'hecho' ? 'text-emerald-700' : p.estado === 'en_curso' ? 'text-amber-700' : 'text-stone-400'}`} aria-hidden="true" />
                        <div>
                          <p className="font-semibold text-stone-900">{simple(p.procedimiento)}</p>
                          <p className="text-sm text-stone-600">{p.estado === 'hecho' ? 'Hecho' : p.estado === 'en_curso' ? 'En curso' : 'Pendiente'}{p.piezas.length ? ` · diente ${p.piezas.join(', ')}` : ''}</p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )
          )}

          {tab === 'indicaciones' && (
            <div className="space-y-3">
              {INDICACIONES.map((s) => (
                <details key={s.t} className={`${tarjeta} group p-4`}>
                  <summary className="flex min-h-11 cursor-pointer items-center font-display text-lg font-bold">{s.t}</summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-stone-700">{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
                </details>
              ))}
              <p className="rounded-xl bg-brand-50 p-4 text-brand-900">Estas indicaciones son generales. Ante cualquier molestia, comunícate con el consultorio.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
