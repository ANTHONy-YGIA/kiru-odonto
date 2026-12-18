import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Send, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Ilustracion } from '../components/Ilustraciones'
import { Logo } from '../components/Logo'
import { btn, tarjeta } from '../components/ui'
import { enviarEvaluacion, ErrorAmigable } from '../data/repository'
import type { Completo, EvaluacionNueva } from '../types'

/*
 * Etapa 2 · Evaluación con usuarios reales (ruta /evaluacion, sin enlace desde el sitio).
 * Anónima: solo rango de edad, perfil y uso del celular. Tareas con SEQ, SUS (10 ítems) y UEQ-S (8 pares).
 * El borrador se guarda en este equipo para no perder nada al cambiar de pestaña hacia la demo.
 */

const BORRADOR = 'kiru-evaluacion'
const ENVIADA = 'kiru-evaluacion-enviada'
const DEMO = `${window.location.origin}${window.location.pathname}#/demo`

const TAREAS = [
  { titulo: 'Agenda una cita', texto: 'Agenda una cita nueva para cualquier paciente, en un horario libre.' },
  { titulo: 'Encuentra una alergia', texto: 'Encuentra a un paciente que tenga alergia a la penicilina y abre su ficha.' },
  { titulo: 'Marca una caries', texto: 'En la ficha de cualquier paciente, marca una caries en una pieza del odontograma.' },
  { titulo: 'Mira los reportes', texto: 'Abre los reportes del consultorio y revisa cómo fue la asistencia de los últimos 7 días.' },
]

// SUS en español (adaptación de Brooke, 1996), con el nombre del sistema. Impares en positivo, pares en negativo.
const SUS = [
  'Creo que me gustaría usar Bio Salud-Oral con frecuencia.',
  'Encontré Bio Salud-Oral innecesariamente complejo.',
  'Pensé que Bio Salud-Oral era fácil de usar.',
  'Creo que necesitaría la ayuda de una persona con conocimientos técnicos para poder usar Bio Salud-Oral.',
  'Encontré que las distintas funciones de Bio Salud-Oral estaban bien integradas.',
  'Pensé que había demasiada inconsistencia en Bio Salud-Oral.',
  'Imagino que la mayoría de las personas aprendería a usar Bio Salud-Oral muy rápidamente.',
  'Encontré Bio Salud-Oral muy engorroso (difícil) de usar.',
  'Me sentí muy seguro/a usando Bio Salud-Oral.',
  'Necesité aprender muchas cosas antes de poder empezar a usar Bio Salud-Oral.',
]

// UEQ-S, versión oficial en español (Schrepp, Hinderks y Thomaschewski, 2017). Izquierda = negativo. 1–4 pragmática, 5–8 hedónica.
const UEQ: [string, string][] = [
  ['obstructivo', 'impulsor'],
  ['complicado', 'fácil'],
  ['ineficiente', 'eficiente'],
  ['confuso', 'claro'],
  ['aburrido', 'emocionante'],
  ['no interesante', 'interesante'],
  ['convencional', 'original'],
  ['común', 'vanguardista'],
]

const EDADES = [['18-24', '18 a 24'], ['25-34', '25 a 34'], ['35-44', '35 a 44'], ['45-59', '45 a 59'], ['60+', '60 o más']] as const
const PERFILES = [['estudiante', 'Estudiante'], ['paciente', 'Paciente'], ['salud', 'Trabajador/a de salud'], ['otro', 'Otro']] as const
const USO = [['varias_horas', 'Varias horas al día'], ['diario', 'Todos los días, un rato'], ['semanal', 'Algunas veces por semana'], ['casi_nunca', 'Casi nunca']] as const
const COMPLETO = [['si', 'Sí'], ['dificultad', 'Sí, con dificultad'], ['no', 'No']] as const

interface Borrador {
  paso: number
  inicio: number | null
  consentimiento: boolean
  edad_rango?: EvaluacionNueva['edad_rango']
  perfil?: EvaluacionNueva['perfil']
  uso_celular?: EvaluacionNueva['uso_celular']
  completo: (Completo | null)[]
  seq: (number | null)[]
  sus: (number | null)[]
  ueq: (number | null)[]
  gusto: string
  confusion: string
  mejora: string
}

const vacio = (): Borrador => ({
  paso: 0, inicio: null, consentimiento: false, completo: [null, null, null, null], seq: [null, null, null, null],
  sus: Array(10).fill(null), ueq: Array(8).fill(null), gusto: '', confusion: '', mejora: '',
})

function leerBorrador(): Borrador {
  try {
    const b = JSON.parse(localStorage.getItem(BORRADOR) ?? 'null')
    return b && typeof b.paso === 'number' ? { ...vacio(), ...b } : vacio()
  } catch { return vacio() }
}

// Pasos: 0 consentimiento · 1 sobre ti · 2 instrucciones · 3–6 tareas · 7 SUS · 8 UEQ-S · 9 preguntas abiertas
const TOTAL = 10
const NOMBRES_PASO = ['Antes de empezar', 'Sobre ti', 'Cómo funciona', 'Tarea 1', 'Tarea 2', 'Tarea 3', 'Tarea 4', 'Tu opinión (1 de 2)', 'Tu opinión (2 de 2)', 'Para terminar']

type Faltante = { id: string; texto: string }

export function Evaluacion() {
  const [b, setB] = useState<Borrador>(leerBorrador)
  const [faltan, setFaltan] = useState<Faltante[]>([])
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [enviada, setEnviada] = useState(() => !!localStorage.getItem(ENVIADA) && leerBorrador().paso === 0)
  const titulo = useRef<HTMLHeadingElement>(null)
  const resumen = useRef<HTMLDivElement>(null)
  const primerRender = useRef(true)
  const [intento, setIntento] = useState(0)
  // Si falta algo, el foco va al resumen de errores (ya renderizado), que el lector de pantalla anuncia.
  useEffect(() => { if (intento) resumen.current?.focus() }, [intento])

  useEffect(() => { document.title = 'Evaluación · Bio Salud-Oral' }, [])
  useEffect(() => { localStorage.setItem(BORRADOR, JSON.stringify(b)) }, [b])
  // Al cambiar de paso: arriba y foco en el título (el lector de pantalla anuncia dónde está).
  useEffect(() => {
    if (primerRender.current) { primerRender.current = false; return }
    window.scrollTo({ top: 0 })
    titulo.current?.focus()
  }, [b.paso, enviada])

  const poner = (cambio: Partial<Borrador>) => { setB((x) => ({ ...x, ...cambio })); setError('') }
  const enLista = <T,>(lista: T[], i: number, v: T) => lista.map((x, k) => (k === i ? v : x))

  function validar(): Faltante[] {
    const f: Faltante[] = []
    if (b.paso === 0 && !b.consentimiento) f.push({ id: 'ev-consentimiento', texto: 'Marca que aceptas participar.' })
    if (b.paso === 1) {
      if (!b.edad_rango) f.push({ id: 'ev-edad', texto: 'Elige tu rango de edad.' })
      if (!b.perfil) f.push({ id: 'ev-perfil', texto: 'Elige qué te describe mejor.' })
      if (!b.uso_celular) f.push({ id: 'ev-uso', texto: 'Elige cuánto usas el celular.' })
    }
    if (b.paso >= 3 && b.paso <= 6) {
      const t = b.paso - 3
      if (!b.completo[t]) f.push({ id: `ev-t${t}-completo`, texto: '¿Completaste la tarea?' })
      if (!b.seq[t]) f.push({ id: `ev-t${t}-seq`, texto: '¿Qué tan difícil o fácil fue?' })
    }
    if (b.paso === 7) b.sus.forEach((v, i) => { if (!v) f.push({ id: `ev-sus-${i}`, texto: `Afirmación ${i + 1}` }) })
    if (b.paso === 8) b.ueq.forEach((v, i) => { if (!v) f.push({ id: `ev-ueq-${i}`, texto: `Par ${i + 1}: ${UEQ[i][0]} / ${UEQ[i][1]}` }) })
    return f
  }

  function siguiente() {
    const f = validar()
    setFaltan(f)
    if (f.length) { setIntento((k) => k + 1); return }
    poner({ paso: Math.min(TOTAL - 1, b.paso + 1), inicio: b.inicio ?? Date.now() })
  }
  function atras() { setFaltan([]); poner({ paso: Math.max(0, b.paso - 1) }) }

  async function enviar() {
    if (!b.edad_rango || !b.perfil || !b.uso_celular || b.completo.some((x) => !x) || b.seq.some((x) => !x) || b.sus.some((x) => !x) || b.ueq.some((x) => !x)) {
      setError('Falta alguna respuesta de los pasos anteriores. Usa "Atrás" para revisarlas.')
      return
    }
    setEnviando(true)
    setError('')
    const t = (i: number) => ({ [`t${i + 1}_completo`]: b.completo[i], [`t${i + 1}_seq`]: b.seq[i] })
    try {
      await enviarEvaluacion({
        consentimiento: true, edad_rango: b.edad_rango, perfil: b.perfil, uso_celular: b.uso_celular,
        ...t(0), ...t(1), ...t(2), ...t(3),
        sus: b.sus as number[], ueq: b.ueq as number[],
        gusto: b.gusto.trim().slice(0, 1500), confusion: b.confusion.trim().slice(0, 1500), mejora: b.mejora.trim().slice(0, 1500),
        dispositivo: matchMedia('(pointer: coarse)').matches || innerWidth < 768 ? 'movil' : 'escritorio',
        duracion_seg: b.inicio ? Math.min(86400, Math.round((Date.now() - b.inicio) / 1000)) : null,
      } as EvaluacionNueva)
      localStorage.removeItem(BORRADOR)
      localStorage.setItem(ENVIADA, new Date().toISOString())
      setB(vacio())
      setEnviada(true)
    } catch (e) {
      setError(e instanceof ErrorAmigable || e instanceof Error ? e.message : 'No pudimos guardar tus respuestas. Inténtalo otra vez.')
    } finally {
      setEnviando(false)
    }
  }

  if (enviada) return (
    <Marco>
      <section className={`${tarjeta} flex flex-col items-center p-8 text-center`} aria-labelledby="ev-titulo">
        <Ilustracion nombre="alDia" size={120} />
        <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="mt-2 text-3xl font-semibold tracking-tight">¡Gracias por tu tiempo!</h1>
        <p className="mt-2 max-w-md text-stone-700" role="status">Tus respuestas se guardaron de forma anónima. Ya puedes cerrar esta pestaña y la de la demo.</p>
        <p className="mt-4 max-w-md text-sm text-stone-600">¿Otra persona va a responder en este mismo equipo? Puede empezar desde cero:</p>
        <button type="button" className={`${btn.secundario} mt-2`} onClick={() => { setB(vacio()); setEnviada(false) }}>Empezar una nueva respuesta</button>
      </section>
    </Marco>
  )

  const paso = b.paso
  const tarea = paso >= 3 && paso <= 6 ? paso - 3 : -1

  return (
    <Marco>
      <div className="mb-5">
        <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
          <label htmlFor="ev-progreso" className="font-semibold text-tinta">Paso {paso + 1} de {TOTAL}</label>
          <span className="text-stone-600">{NOMBRES_PASO[paso]}</span>
        </div>
        <progress id="ev-progreso" className="progreso" max={TOTAL} value={paso + 1} />
      </div>

      {faltan.length > 0 && (
        <div ref={resumen} tabIndex={-1} role="alert" className="mb-4 rounded-2xl bg-coral-50 p-4 text-coral-800 ring-1 ring-coral-200">
          <p className="font-semibold">Falta responder {faltan.length === 1 ? '1 pregunta' : `${faltan.length} preguntas`}:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {faltan.map((x) => <li key={x.id}><a href={`#${x.id}`} className="underline underline-offset-2" onClick={(e) => { e.preventDefault(); const el = document.getElementById(x.id); el?.scrollIntoView({ block: 'center' }); el?.querySelector('input')?.focus() }}>{x.texto}</a></li>)}
          </ul>
        </div>
      )}

      <section className={`${tarjeta} p-4 sm:p-7`} aria-labelledby="ev-titulo">
        {paso === 0 && (<>
          <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="text-3xl font-semibold tracking-tight sm:text-4xl">Ayúdanos a evaluar Bio Salud-Oral</h1>
          <p className="mt-3 text-stone-700">Bio Salud-Oral es la app de un consultorio dental para manejar citas e historias clínicas desde el celular. Queremos saber qué tan fácil es de usar.</p>
          <ul className="mt-4 space-y-2 text-stone-700">
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-bio-700" aria-hidden="true" />Toma de 5 a 7 minutos.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-bio-700" aria-hidden="true" />Harás 4 tareas cortas en una demo con datos ficticios y responderás unas preguntas.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-bio-700" aria-hidden="true" />Evaluamos la app, no a ti: no hay respuestas correctas ni incorrectas.</li>
          </ul>
          <div id="ev-consentimiento" className={`mt-5 rounded-2xl p-4 ring-1 ${faltan.some((x) => x.id === 'ev-consentimiento') ? 'bg-coral-50 ring-coral-200' : 'bg-lienzo ring-bio-100'}`}>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={b.consentimiento} onChange={(e) => poner({ consentimiento: e.target.checked })} className="mt-1 size-6 shrink-0 accent-bio-700" />
              <span className="text-sm text-tinta">
                <span className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="size-4 text-bio-700" aria-hidden="true" /> Soy mayor de 18 años y acepto participar</span>
                La evaluación es anónima: no pedimos tu nombre, correo ni teléfono. Solo guardamos tu rango de edad, tu perfil, cuánto usas el celular y tus respuestas, que se usarán únicamente para un trabajo del curso Interacción Humano Computador (UNAP). Puedes dejarla en cualquier momento.
              </span>
            </label>
          </div>
        </>)}

        {paso === 1 && (<>
          <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="text-3xl font-semibold tracking-tight">Sobre ti</h1>
          <p className="mt-2 text-stone-700">Solo para entender los resultados. Nada de esto te identifica.</p>
          <div className="mt-5 space-y-6">
            <Opciones id="ev-edad" leyenda="¿Cuál es tu rango de edad?" opciones={EDADES.map(([v, t]) => [v, t])} valor={b.edad_rango} onCambio={(v) => poner({ edad_rango: v as Borrador['edad_rango'] })} cols="grid-cols-2 sm:grid-cols-5" faltante={faltan} />
            <Opciones id="ev-perfil" leyenda="¿Qué te describe mejor?" opciones={PERFILES.map(([v, t]) => [v, t])} valor={b.perfil} onCambio={(v) => poner({ perfil: v as Borrador['perfil'] })} cols="grid-cols-1 sm:grid-cols-2" faltante={faltan} />
            <Opciones id="ev-uso" leyenda="¿Cuánto usas el celular?" opciones={USO.map(([v, t]) => [v, t])} valor={b.uso_celular} onCambio={(v) => poner({ uso_celular: v as Borrador['uso_celular'] })} cols="grid-cols-1 sm:grid-cols-2" faltante={faltan} />
          </div>
        </>)}

        {paso === 2 && (<>
          <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="text-3xl font-semibold tracking-tight">Cómo funciona</h1>
          <ol className="mt-4 space-y-3 text-stone-700">
            <Instruccion n={1}>Abre la demo con el botón de abajo. Se abre <b>en otra pestaña</b> y deja esta abierta.</Instruccion>
            <Instruccion n={2}>En la demo eres <b>el doctor del consultorio</b>. Todos los datos son ficticios: puedes tocar y cambiar lo que quieras.</Instruccion>
            <Instruccion n={3}>Vuelve a esta pestaña para leer cada tarea, hazla en la demo y regresa aquí a responder. Tus respuestas no se pierden al cambiar de pestaña.</Instruccion>
            <Instruccion n={4}>Si una tarea te toma más de 2 minutos, déjala y marca que no la completaste: eso también nos ayuda.</Instruccion>
          </ol>
          <a href={DEMO} target="_blank" rel="noopener" className={`${btn.menta} mt-6 w-full sm:w-auto`}>
            Abrir la demo <ExternalLink className="size-5" aria-hidden="true" /><span className="sr-only">(se abre en una pestaña nueva)</span>
          </a>
        </>)}

        {tarea >= 0 && (<>
          <p className="text-sm font-semibold text-bio-700">Tarea {tarea + 1} de 4</p>
          <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="text-3xl font-semibold tracking-tight">{TAREAS[tarea].titulo}</h1>
          <p className="mt-3 rounded-2xl bg-bio-50 p-4 text-lg text-tinta">{TAREAS[tarea].texto}</p>
          <a href={DEMO} target="_blank" rel="noopener" className={`${btn.secundario} mt-3`}>
            Ir a la demo <ExternalLink className="size-4" aria-hidden="true" /><span className="sr-only">(se abre en una pestaña nueva)</span>
          </a>
          <p className="mt-3 text-sm text-stone-600">Cuando termines (o si decides dejarla), responde aquí:</p>
          <div className="mt-4 space-y-6">
            <Opciones id={`ev-t${tarea}-completo`} leyenda="¿Completaste la tarea?" opciones={COMPLETO.map(([v, t]) => [v, t])} valor={b.completo[tarea] ?? undefined}
              onCambio={(v) => poner({ completo: enLista(b.completo, tarea, v as Completo) })} cols="grid-cols-1 sm:grid-cols-3" faltante={faltan} />
            <Escala id={`ev-t${tarea}-seq`} leyenda="En general, ¿qué tan difícil o fácil fue esta tarea?" n={7} extremos={['Muy difícil', 'Muy fácil']}
              valor={b.seq[tarea]} onCambio={(v) => poner({ seq: enLista(b.seq, tarea, v) })} faltante={faltan} />
          </div>
        </>)}

        {paso === 7 && (<>
          <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="text-3xl font-semibold tracking-tight">¿Qué te pareció?</h1>
          <p className="mt-2 text-stone-700">Indica qué tan de acuerdo estás con cada afirmación. Responde rápido, con tu primera impresión.</p>
          <div className="mt-5 space-y-5">
            {SUS.map((texto, i) => (
              <Escala key={i} id={`ev-sus-${i}`} leyenda={`${i + 1}. ${texto}`} n={5} extremos={['Totalmente en desacuerdo', 'Totalmente de acuerdo']}
                valor={b.sus[i]} onCambio={(v) => poner({ sus: enLista(b.sus, i, v) })} faltante={faltan} separada />
            ))}
          </div>
        </>)}

        {paso === 8 && (<>
          <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="text-3xl font-semibold tracking-tight">Bio Salud-Oral es…</h1>
          <p className="mt-2 text-stone-700">En cada fila, elige el punto que mejor describe la app: más cerca de la palabra de la izquierda o de la derecha. El 4 es neutral.</p>
          <div className="mt-5 space-y-5">
            {UEQ.map(([izq, der], i) => (
              <Escala key={i} id={`ev-ueq-${i}`} leyenda={`${izq} o ${der}`} n={7} extremos={[izq, der]} par
                valor={b.ueq[i]} onCambio={(v) => poner({ ueq: enLista(b.ueq, i, v) })} faltante={faltan} separada />
            ))}
          </div>
        </>)}

        {paso === 9 && (<>
          <h1 id="ev-titulo" ref={titulo} tabIndex={-1} className="text-3xl font-semibold tracking-tight">Para terminar</h1>
          <p className="mt-2 text-stone-700">Tres preguntas abiertas. Son opcionales, pero tus palabras nos ayudan mucho.</p>
          <div className="mt-5 space-y-5">
            <Abierta id="ev-gusto" etiqueta="¿Qué te gustó?" valor={b.gusto} onCambio={(v) => poner({ gusto: v })} />
            <Abierta id="ev-confusion" etiqueta="¿Qué te confundió?" valor={b.confusion} onCambio={(v) => poner({ confusion: v })} />
            <Abierta id="ev-mejora" etiqueta="¿Qué mejorarías?" valor={b.mejora} onCambio={(v) => poner({ mejora: v })} />
          </div>
          <p role="alert" className="mt-4 text-sm font-medium text-coral-700">{error}</p>
        </>)}

        <div className={`mt-7 flex gap-3 ${paso === 0 ? 'justify-end' : 'justify-between'}`}>
          {paso > 0 && <button type="button" className={btn.secundario} onClick={atras}><ArrowLeft className="size-5" aria-hidden="true" /> Atrás</button>}
          {paso < TOTAL - 1
            ? <button type="button" className={btn.primario} onClick={siguiente}>{paso === 0 ? 'Comenzar' : 'Siguiente'} <ArrowRight className="size-5" aria-hidden="true" /></button>
            : <button type="button" className={btn.primario} onClick={enviar} disabled={enviando}><Send className="size-5" aria-hidden="true" /> {enviando ? 'Enviando…' : 'Enviar respuestas'}</button>}
        </div>
      </section>
    </Marco>
  )
}

function Marco({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-lienzo">
      <header className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Logo alto={40} />
        <span className="text-sm font-semibold text-stone-600">Evaluación de la app</span>
      </header>
      <main className="mx-auto max-w-2xl px-4 pt-1 pb-16 sm:px-6">{children}</main>
    </div>
  )
}

function Instruccion({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-bio-900 font-display font-semibold text-white" aria-hidden="true">{n}</span>
      <span className="pt-1">{children}</span>
    </li>
  )
}

const opcionCls = 'flex min-h-12 w-full cursor-pointer items-center justify-center rounded-2xl border-2 px-3 py-2 text-center font-semibold transition-colors duration-150 border-bio-100 bg-white text-tinta hover:border-bio-500 peer-checked:border-bio-900 peer-checked:bg-bio-900 peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-bio-700'

/** Grupo de opciones con radios nativos (teclado con flechas, lector de pantalla) dibujados como botones grandes. */
function Opciones({ id, leyenda, opciones, valor, onCambio, cols, faltante }: {
  id: string; leyenda: string; opciones: (readonly [string, string])[]; valor?: string; onCambio: (v: string) => void; cols: string; faltante: Faltante[]
}) {
  const falta = faltante.some((x) => x.id === id)
  return (
    <fieldset id={id} aria-describedby={falta ? `${id}-err` : undefined}>
      <legend className="mb-2 font-semibold text-tinta">{leyenda}</legend>
      <div className={`grid gap-2 ${cols}`}>
        {opciones.map(([v, t]) => (
          <label key={v} className="relative">
            <input type="radio" name={id} value={v} checked={valor === v} onChange={() => onCambio(v)} className="peer sr-only" />
            <span className={opcionCls}>{t}</span>
          </label>
        ))}
      </div>
      {falta && <p id={`${id}-err`} className="mt-1.5 text-sm font-medium text-coral-700">Elige una opción.</p>}
    </fieldset>
  )
}

/**
 * Escala numérica (SUS 1–5, SEQ 1–7, UEQ-S 1–7). Los extremos se ven arriba y forman parte del nombre accesible de cada punto
 * ("1, Muy difícil"), así quien usa lector de pantalla sabe hacia dónde va la escala.
 */
function Escala({ id, leyenda, n, extremos, valor, onCambio, faltante, separada, par }: {
  id: string; leyenda: string; n: number; extremos: [string, string]; valor: number | null; onCambio: (v: number) => void; faltante: Faltante[]; separada?: boolean; par?: boolean
}) {
  const falta = faltante.some((x) => x.id === id)
  const nombre = (k: number) => (k === 1 ? `${k}, ${extremos[0]}` : k === n ? `${k}, ${extremos[1]}` : k === (n + 1) / 2 && par ? `${k}, neutral` : String(k))
  return (
    <fieldset id={id} aria-describedby={falta ? `${id}-err` : undefined}
      className={separada ? `border-b border-bio-100 pb-4 sm:rounded-2xl sm:border-0 sm:p-4 sm:ring-1 ${falta ? 'bg-coral-50 outline-8 outline-coral-50 sm:outline-0 sm:ring-coral-200' : 'sm:ring-bio-100'}` : ''}>
      <legend className={par ? 'sr-only' : `mb-2 font-semibold text-tinta`}>{par ? `Bio Salud-Oral es: del 1, ${extremos[0]}, al ${n}, ${extremos[1]}` : leyenda}</legend>
      <div className={`flex justify-between gap-3 text-sm ${par ? 'mb-2 text-base font-semibold text-tinta' : 'mb-1.5 text-stone-600'}`} aria-hidden="true">
        <span>{extremos[0]}</span><span className="text-right">{extremos[1]}</span>
      </div>
      <div className="grid gap-0.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {Array.from({ length: n }, (_, i) => i + 1).map((k) => (
          <label key={k} className="relative">
            <input type="radio" name={id} value={k} checked={valor === k} onChange={() => onCambio(k)} className="peer sr-only" aria-label={nombre(k)} />
            <span className={`${opcionCls} px-0 font-display text-lg`} aria-hidden="true">{k}</span>
          </label>
        ))}
      </div>
      {falta && <p id={`${id}-err`} className="mt-1.5 text-sm font-medium text-coral-700">Elige un número.</p>}
    </fieldset>
  )
}

function Abierta({ id, etiqueta, valor, onCambio }: { id: string; etiqueta: string; valor: string; onCambio: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-semibold text-tinta">{etiqueta} <span className="font-normal text-stone-600">(opcional)</span></label>
      <textarea id={id} rows={3} maxLength={1500} value={valor} onChange={(e) => onCambio(e.target.value)}
        className="block w-full rounded-2xl border border-bio-100 bg-white px-4 py-3 text-base text-tinta focus:border-bio-600 focus:ring-2 focus:ring-bio-200 focus:outline-none" />
    </div>
  )
}
