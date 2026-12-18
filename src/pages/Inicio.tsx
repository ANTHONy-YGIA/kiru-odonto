import { motion, useReducedMotion } from 'framer-motion'
import { CalendarCheck2, CalendarPlus, Check, ChevronRight, Clock, LogIn, MapPin, MessageCircle, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IlustracionServicio } from '../components/Ilustraciones'
import { FirmaKiru, Logo } from '../components/Logo'
import { btn, Esqueleto } from '../components/ui'
import { consultorioPublico } from '../data/repository'
import { capitalizar, diaRelativo, hora } from '../lib/fechas'
import { estadoApertura, resumenHorario } from '../lib/horario'
import { enlaceConsultorio } from '../lib/whatsapp'
import { useCuenta } from '../store/cuenta'
import type { ConsultorioPublico, Horario } from '../types'

const SLUG = (import.meta.env.VITE_CONSULTORIO_SLUG as string | undefined) ?? 'bio-salud-oral'
const HORARIO_BASE: Horario = { dias: [1, 2, 3, 4, 5, 6], bloques: [['09:00', '13:00'], ['15:00', '19:00']], slot: 30 }

const SERVICIOS = [
  ['evaluacion', 'Evaluación', 'Revisión completa y un plan claro desde la primera cita.'],
  ['limpieza', 'Limpieza dental', 'Profilaxis y destartraje para mantener tus encías sanas.'],
  ['resina', 'Curaciones', 'Resinas del color de tu diente, sin metal.'],
  ['endodoncia', 'Endodoncia', 'Tratamiento de conducto para salvar tu pieza.'],
  ['extraccion', 'Extracciones', 'Incluye terceras molares, con indicaciones claras.'],
  ['ortodoncia', 'Ortodoncia', 'Brackets y controles mensuales.'],
] as const

const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export function Inicio() {
  const [c, setC] = useState<ConsultorioPublico | null | undefined>(undefined)
  const reducir = useReducedMotion()
  const cuenta = useCuenta()
  useEffect(() => { void cuenta.cargar() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const esPaciente = cuenta.tipo === 'paciente'
  // "Pedir cita": con sesión de paciente va directo a elegir horario; si no, pide iniciar sesión y vuelve ahí.
  const rutaPedir = (inicio?: string) => {
    const destino = `/portal/pedir${inicio ? `?inicio=${encodeURIComponent(inicio)}` : ''}`
    return esPaciente ? destino : `/ingresar?volver=${encodeURIComponent(destino)}`
  }
  useEffect(() => {
    const cargar = () => consultorioPublico(SLUG).then(setC).catch(() => setC(null))
    cargar()
    const t = setInterval(cargar, 60000) // horarios libres "en vivo": se refrescan cada minuto
    return () => clearInterval(t)
  }, [])

  const horario = c?.horario ?? HORARIO_BASE
  const apertura = estadoApertura(horario)
  const ciudad = c?.ciudad || 'Juliaca, Puno'
  const direccion = c?.direccion || ''
  const lugar = c?.mapa_query || [direccion, ciudad].filter(Boolean).join(', ')
  const wa = (texto: string) => enlaceConsultorio(c?.whatsapp ?? '', texto)
  const pedirGeneral = wa('Hola, quisiera pedir una cita en Bio Salud-Oral.')

  return (
    <div className="min-h-dvh bg-lienzo">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link to="/" className="shrink-0"><span className="sm:hidden" role="img" aria-label="Bio Salud-Oral, inicio"><Logo variante="isotipo" alto={44} /></span><span className="hidden sm:block"><Logo alto={46} /></span></Link>
        <nav aria-label="Secciones" className="hidden gap-1 rounded-full bg-white p-1.5 shadow-[var(--shadow-soft)] md:flex">
          {[['servicios', 'Servicios'], ['horario', 'Horario'], ['ubicacion', 'Ubicación']].map(([id, t]) => (
            <button key={id} type="button" onClick={() => ir(id)} className="min-h-10 rounded-full px-4 font-medium text-stone-700 hover:bg-bio-50 hover:text-bio-900">{t}</button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {esPaciente ? (
            <Link to="/portal" className={btn.primario}><UserRound className="size-5" aria-hidden="true" /> Mi portal</Link>
          ) : cuenta.tipo === 'personal' ? (
            <Link to="/app/hoy" className={btn.primario}>Ir al panel</Link>
          ) : (<>
            <Link to="/ingresar" className={`${btn.fantasma} whitespace-nowrap`}><LogIn className="size-5" aria-hidden="true" /> Iniciar sesión</Link>
            <span className="hidden sm:block"><Link to="/registro" className={btn.primario}>Crear cuenta</Link></span>
          </>)}
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pt-6 text-center sm:px-6 lg:pt-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold shadow-[var(--shadow-soft)]">
            <span className={`size-2 rounded-full ${apertura.abierto ? 'bg-bio-500 shadow-[0_0_0_4px_var(--color-bio-100)]' : 'bg-stone-400'}`} aria-hidden="true" />
            {apertura.texto}
          </span>
          <h1 className="mx-auto mt-6 max-w-[15ch] text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-6xl lg:text-7xl">
            Cuidamos tu sonrisa, de cerca y sin esperas.
          </h1>
          <p className="mx-auto mt-5 max-w-[52ch] text-lg text-stone-700">
            Centro odontológico en {ciudad.split(',')[0]}. Pide tu cita en línea eligiendo un horario libre, recibe un recordatorio antes de tu cita y revisa tu tratamiento desde el celular.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={rutaPedir()} className={`${btn.menta} min-h-14 text-lg`}>
              <CalendarPlus className="size-5" aria-hidden="true" /> Pedir cita
            </Link>
            {esPaciente
              ? <Link to="/portal" className={`${btn.secundario} min-h-14 text-lg`}><CalendarCheck2 className="size-5" aria-hidden="true" /> Mis citas</Link>
              : <Link to="/registro" className={`${btn.secundario} min-h-14 text-lg`}>Crear cuenta</Link>}
          </div>
          <p className="mt-4 text-stone-700">
            ¿Prefieres escribirnos? <a href={pedirGeneral} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1 font-semibold text-bio-700 underline underline-offset-2">
              <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp {c?.whatsapp ? `+${c.whatsapp.replace(/^51/, '51 ').replace(/(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3')}` : ''}</a>
          </p>

          {/* Escena: horarios libres en vivo + ejemplo de cita + ejemplo de recordatorio */}
          <motion.div className="mt-12 grid items-start gap-4 text-left lg:grid-cols-[1fr_1.15fr_1fr]"
            initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
            <motion.article variants={aparecer} className="order-2 rounded-[28px] bg-white p-5 shadow-[var(--shadow-soft)] lg:order-1 lg:mt-10">
              <p className="text-sm font-semibold text-stone-600">Así verás tu cita en tu portal</p>
              <p className="mt-2 font-display text-3xl leading-tight font-semibold">Martes<br />10:30</p>
              <p className="text-stone-600">Limpieza dental</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-bio-700"><Check className="size-4" aria-hidden="true" /> Asistencia confirmada</p>
              <p className="mt-3 text-xs text-stone-600">Ejemplo ilustrativo</p>
            </motion.article>

            <motion.section variants={aparecer} aria-labelledby="libres-t" className="order-1 rounded-[28px] bg-white p-5 shadow-[0_24px_50px_-24px_rgb(11_77_59/0.45)] ring-2 ring-bio-100 lg:order-2">
              <div className="flex items-center justify-between gap-2">
                <h2 id="libres-t" className="text-xl font-semibold">Próximos horarios libres</h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-bio-700"><span className="size-2 animate-pulse rounded-full bg-bio-500" aria-hidden="true" /> En vivo</span>
              </div>
              <ul className="mt-3 divide-y divide-bio-50" aria-live="polite">
                {c === undefined && Array.from({ length: 5 }, (_, i) => <li key={i} className="py-2"><Esqueleto className="h-10" /></li>)}
                {c?.libres.map((iso) => {
                  const d = new Date(iso)
                  return (
                    <li key={iso}>
                      <Link to={rutaPedir(iso)}
                        className="group flex min-h-13 items-center gap-3 rounded-2xl px-2 py-2 hover:bg-bio-50">
                        <span className="w-24 text-sm text-stone-600">{capitalizar(diaRelativo(d).split(' ').slice(0, 2).join(' '))}</span>
                        <span className="flex-1 font-display text-xl font-semibold tabular-nums">{hora(d)}</span>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-bio-700">Pedir <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
                      </Link>
                    </li>
                  )
                })}
                {c?.libres.length === 0 && <li className="py-4 text-stone-600">No quedan horarios libres esta semana. Escríbenos y te avisamos si se libera uno.</li>}
                {c === null && <li className="py-4 text-stone-600">No pudimos cargar los horarios. Escríbenos por WhatsApp y te ayudamos.</li>}
              </ul>
              <p className="mt-3 border-t border-dashed border-bio-100 pt-3 text-xs text-stone-600">Salen de la agenda del consultorio. Toca uno para pedir tu cita en ese horario.</p>
            </motion.section>

            <motion.article variants={aparecer} className="order-3 rounded-[28px] bg-white p-4 shadow-[var(--shadow-soft)] lg:mt-16">
              <p className="mb-2 text-sm font-semibold text-stone-600">Te recordamos tu cita por correo y notificación</p>
              <p className="rounded-2xl bg-lienzo p-3 text-sm">Hola, te recordamos tu cita de mañana a las 10:30 en Bio Salud-Oral. ¿Asistirás?</p>
              <p className="mt-3 flex gap-2" aria-hidden="true">
                <span className="rounded-full bg-bio-900 px-4 py-2 text-sm font-semibold text-white">Asistiré</span>
                <span className="rounded-full px-4 py-2 text-sm font-semibold text-coral-700 ring-2 ring-coral-200">No podré ir</span>
              </p>
              <p className="mt-3 text-xs text-stone-600">Ejemplo ilustrativo</p>
            </motion.article>
          </motion.div>
        </section>

        <section id="servicios" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-20 sm:px-6">
          <h2 className="text-center text-4xl font-semibold tracking-tight">Servicios</h2>
          <p className="mt-2 text-center text-stone-700">Todo lo que necesitas para una sonrisa sana, explicado con claridad.</p>
          <motion.ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" initial={reducir ? false : 'hidden'} whileInView="show" viewport={{ once: true, margin: '-60px' }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
            {SERVICIOS.map(([k, t, d]) => (
              <motion.li key={k} variants={aparecer} className="rounded-[28px] bg-white p-6 shadow-[var(--shadow-soft)]">
                <IlustracionServicio tipo={k} size={76} />
                <h3 className="mt-3 text-xl font-semibold">{t}</h3>
                <p className="mt-1 text-stone-700">{d}</p>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
          <div id="horario" className="scroll-mt-4 rounded-[28px] bg-bio-900 p-7 text-bio-50">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold ${apertura.abierto ? 'bg-sol-300 text-bio-950' : 'bg-white/15 text-white'}`}>
              <Clock className="size-4" aria-hidden="true" /> {apertura.abierto ? 'Abierto ahora' : 'Cerrado ahora'}
            </span>
            <h2 className="mt-4 text-3xl font-semibold text-white">Horario de atención</h2>
            <dl className="mt-4">
              {resumenHorario(horario).map(([d, h]) => (
                <div key={d} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-white/15 py-3">
                  <dt>{d}</dt><dd className="font-semibold text-white">{h}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div id="ubicacion" className="relative min-h-80 scroll-mt-4 overflow-hidden rounded-[28px] bg-bio-50 shadow-[var(--shadow-soft)]">
            <iframe title={`Mapa: ${lugar}`} src={`https://www.google.com/maps?q=${encodeURIComponent(lugar)}&output=embed`}
              className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-[var(--shadow-soft)]">
              <div>
                <p className="font-semibold">{direccion || 'Dirección por confirmar'}</p>
                <p className="text-sm text-stone-600">{ciudad}</p>
              </div>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar)}`} target="_blank" rel="noopener" className={`${btn.primario} min-h-11`}>
                <MapPin className="size-5" aria-hidden="true" /> Cómo llegar
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-bio-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} Centro Odontológico Bio Salud-Oral · {ciudad}</span>
          <span className="flex flex-wrap items-center gap-4"><Link to="/consultorio" className="underline-offset-2 hover:underline">Acceso del personal</Link><FirmaKiru /></span>
        </div>
      </footer>
    </div>
  )
}

const aparecer = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } }
