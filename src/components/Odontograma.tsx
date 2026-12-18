import { AnimatePresence, motion } from 'framer-motion'
import { Eraser, Undo2, X } from 'lucide-react'
import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import { agregarHallazgo, eliminarHallazgo } from '../data/repository'
import { toast, toastError, useSesion } from '../store/session'
import type { Cara, EstadoHallazgo, Hallazgo, TipoHallazgo } from '../types'

const SUP_DER = [18, 17, 16, 15, 14, 13, 12, 11]
const SUP_IZQ = [21, 22, 23, 24, 25, 26, 27, 28]
const INF_DER = [48, 47, 46, 45, 44, 43, 42, 41]
const INF_IZQ = [31, 32, 33, 34, 35, 36, 37, 38]

// Convención clínica: rojo = por tratar, azul = realizado.
const ROJO = '#d6303a'
const AZUL = '#1d4ed8'
const TRAZO = '#7f9a92'

type Herramienta = TipoHallazgo | 'borrar'
const POR_CARA: TipoHallazgo[] = ['caries', 'restauracion']

const HERRAMIENTAS: { id: Herramienta; texto: string; ayuda: string }[] = [
  { id: 'caries', texto: 'Caries', ayuda: 'Cara · rojo' },
  { id: 'restauracion', texto: 'Restauración', ayuda: 'Cara · azul' },
  { id: 'ausente', texto: 'Ausente', ayuda: 'X azul' },
  { id: 'extraccion', texto: 'Extracción', ayuda: 'X roja' },
  { id: 'corona', texto: 'Corona', ayuda: 'Contorno' },
  { id: 'endodoncia', texto: 'Endodoncia', ayuda: 'Conductos' },
  { id: 'sellante', texto: 'Sellante', ayuda: 'Letra S' },
  { id: 'borrar', texto: 'Borrar', ayuda: 'Quita hallazgos' },
]

const NOMBRE: Record<TipoHallazgo, string> = {
  caries: 'caries', restauracion: 'restauración', ausente: 'ausente', extraccion: 'extracción indicada',
  corona: 'corona', endodoncia: 'endodoncia', sellante: 'sellante',
}

const colorHallazgo = (h: Hallazgo) =>
  h.tipo === 'caries' || h.tipo === 'extraccion' ? ROJO : h.tipo === 'restauracion' || h.tipo === 'ausente' ? AZUL : h.estado === 'realizado' ? AZUL : ROJO

function estadoPorDefecto(t: TipoHallazgo, elegido: EstadoHallazgo): EstadoHallazgo {
  if (t === 'caries' || t === 'extraccion') return 'por_tratar'
  if (t === 'restauracion' || t === 'ausente') return 'realizado'
  return elegido
}

const cuadrante = (n: number) => Math.floor(n / 10)
const superior = (n: number) => cuadrante(n) <= 2
export const tipoPieza = (n: number) => { const d = n % 10; return d <= 2 ? 'incisivo' : d === 3 ? 'canino' : d <= 5 ? 'premolar' : 'molar' }
const LADO: Record<number, string> = { 1: 'superior derecho', 2: 'superior izquierdo', 3: 'inferior izquierdo', 4: 'inferior derecho' }

type Pos = 'arriba' | 'abajo' | 'izq' | 'der' | 'centro'
/** Posición dibujada → cara anatómica (vestibular hacia afuera de la boca; mesial hacia la línea media). */
function caraDe(n: number, pos: Pos): Cara {
  if (pos === 'centro') return 'oclusal'
  if (pos === 'arriba') return superior(n) ? 'vestibular' : 'lingual'
  if (pos === 'abajo') return superior(n) ? 'lingual' : 'vestibular'
  const ladoDerechoPaciente = cuadrante(n) === 1 || cuadrante(n) === 4
  if (pos === 'der') return ladoDerechoPaciente ? 'mesial' : 'distal'
  return ladoDerechoPaciente ? 'distal' : 'mesial'
}
const nombreCara = (n: number, c: Cara) =>
  c === 'lingual' ? (superior(n) ? 'palatina' : 'lingual') : c === 'oclusal' ? (n % 10 <= 3 ? 'incisal' : 'oclusal') : c

export function describirPieza(n: number, hs: Hallazgo[]) {
  const propios = hs.filter((h) => h.pieza === n)
  if (propios.length === 0) return `Pieza ${n}: sana`
  return `Pieza ${n}: ` + propios.map((h) => `${NOMBRE[h.tipo]}${h.cara ? ' ' + nombreCara(n, h.cara) : ''}${['corona', 'endodoncia', 'sellante'].includes(h.tipo) ? (h.estado === 'realizado' ? ' realizada' : ' por tratar') : ''}`).join(', ')
}

// ---------------------------------------------------------------- Dibujo ----
// Silueta vestibular de un diente inferior en caja 40×70 (corona arriba, raíz abajo). Los superiores se voltean.
const FORMAS = {
  incisivo: { corona: 'M12 4 Q20 1 28 4 L29 27 Q20 32 11 27 Z', raices: ['M12.5 28 Q20 31 27.5 28 L23 64 Q20 68 17 64 Z'], canales: ['M20 31 L20 62'] },
  canino: { corona: 'M11 9 Q20 -1 29 9 L29 28 Q20 33 11 28 Z', raices: ['M12.5 29 Q20 32 27.5 29 L22.5 67 Q20 70 17.5 67 Z'], canales: ['M20 32 L20 65'] },
  premolar: { corona: 'M8 8 Q12 1 20 4 Q28 1 32 8 L31 28 Q20 33 9 28 Z', raices: ['M11 29 Q20 32 29 29 L23 62 Q20 66 17 62 Z'], canales: ['M20 32 L20 60'] },
  molar: { corona: 'M3 8 Q7 1 13 4 Q20 0 27 4 Q33 1 37 8 L36 28 Q20 34 4 28 Z', raices: ['M6 29 L10 62 Q12.5 65 15 62 L18 31 Z', 'M22 31 L25 62 Q27.5 65 30 62 L34 29 Z'], canales: ['M11 33 L12 60', 'M29 33 L28 60'] },
}

export function Diente({ n, hs, ancho }: { n: number; hs: Hallazgo[]; ancho: number }) {
  const f = FORMAS[tipoPieza(n)]
  const entero = (t: TipoHallazgo) => hs.find((h) => h.tipo === t && h.cara === null)
  const col = (h?: Hallazgo) => (h?.estado === 'realizado' ? AZUL : ROJO)
  const ausente = entero('ausente'), extraccion = entero('extraccion'), corona = entero('corona'), endo = entero('endodoncia'), sell = entero('sellante')
  const caries = hs.some((h) => h.tipo === 'caries')
  return (
    <svg width={ancho} height={ancho * 1.75} viewBox="0 0 40 70" aria-hidden="true" className="overflow-visible">
      <g transform={superior(n) ? 'translate(0,70) scale(1,-1)' : undefined}>
        <g opacity={ausente ? 0.3 : 1}>
          {f.raices.map((r) => <path key={r} d={r} fill="#eef6f2" stroke={TRAZO} strokeWidth="1.4" strokeLinejoin="round" />)}
          <path d={f.corona} fill={caries ? '#fff0f0' : '#fff'} stroke={TRAZO} strokeWidth="1.5" strokeLinejoin="round" />
        </g>
        {endo && f.canales.map((c) => <motion.path key={c} d={c} stroke={col(endo)} strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />)}
        {corona && <motion.path d={f.corona} fill="none" stroke={col(corona)} strokeWidth="3.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />}
        {(ausente || extraccion) && (
          <motion.g stroke={ausente ? AZUL : ROJO} strokeWidth="3.4" strokeLinecap="round" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: '20px 35px' }}>
            <path d="M5 6 L35 62" /><path d="M35 6 L5 62" />
          </motion.g>
        )}
      </g>
      {sell && <text x="20" y={superior(n) ? 56 : 22} textAnchor="middle" fontSize="12" fontWeight="800" fill={col(sell)}>S</text>}
    </svg>
  )
}

function sector(cx: number, cy: number, r1: number, r2: number, a1: number, a2: number) {
  const p = (r: number, a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]
  const [x1, y1] = p(r2, a1), [x2, y2] = p(r2, a2), [x3, y3] = p(r1, a2), [x4, y4] = p(r1, a1)
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`
}
const SECTORES: [Pos, number, number][] = [['arriba', 225, 315], ['der', 315, 405], ['abajo', 45, 135], ['izq', 135, 225]]

function colorCara(n: number, hs: Hallazgo[], pos: Pos) {
  const h = hs.find((x) => x.cara === caraDe(n, pos))
  return !h ? '#fff' : h.tipo === 'caries' ? ROJO : AZUL
}

/** Diagrama de 5 caras. En la cuadrícula es solo puntero (data-pos); en la vista ampliada cada cara es un botón accesible. */
function Caras({ n, hs, size, onCara }: { n: number; hs: Hallazgo[]; size: number; onCara?: (pos: Pos) => void }) {
  const interactivo = !!onCara
  const props = (pos: Pos) => interactivo ? {
    role: 'button', tabIndex: 0, 'aria-label': `Cara ${nombreCara(n, caraDe(n, pos))}${hs.find((x) => x.cara === caraDe(n, pos)) ? `: ${NOMBRE[hs.find((x) => x.cara === caraDe(n, pos))!.tipo]}` : ': sana'}`,
    onClick: () => onCara!(pos),
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCara!(pos) } },
    className: 'cursor-pointer outline-none [&:focus-visible>path]:stroke-[#0e8063] [&:focus-visible>path]:stroke-[3] [&:focus-visible>circle]:stroke-[#0e8063] [&:focus-visible>circle]:stroke-[3] hover:opacity-80',
  } : { 'data-pos': pos }
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden={interactivo ? undefined : true} role={interactivo ? 'group' : undefined} aria-label={interactivo ? `Caras de la pieza ${n}` : undefined}>
      {SECTORES.map(([pos, a1, a2]) => (
        <g key={pos} {...props(pos)}>
          <motion.path d={sector(20, 20, 7, 18, a1, a2)} data-pos={interactivo ? undefined : pos} stroke={TRAZO} strokeWidth="1"
            animate={{ fill: colorCara(n, hs, pos) }} transition={{ duration: 0.25 }} />
        </g>
      ))}
      <g {...props('centro')}>
        <motion.circle cx="20" cy="20" r="7" data-pos={interactivo ? undefined : 'centro'} stroke={TRAZO} strokeWidth="1"
          animate={{ fill: colorCara(n, hs, 'centro') }} transition={{ duration: 0.25 }} />
      </g>
    </svg>
  )
}

type Accion = { tipo: 'agregar'; h: Hallazgo } | { tipo: 'quitar'; h: Hallazgo[] }

export function Odontograma({ pacienteId, hallazgos, setHallazgos }: {
  pacienteId: string; hallazgos: Hallazgo[]; setHallazgos: (h: Hallazgo[]) => void
}) {
  const consultorio = useSesion((s) => s.consultorio)
  const [herr, setHerr] = useState<Herramienta>('caries')
  const [estadoElegido, setEstadoElegido] = useState<EstadoHallazgo>('por_tratar')
  const [arcada, setArcada] = useState<'superior' | 'inferior'>('superior')
  const [sel, setSel] = useState<number>(() => hallazgos[0]?.pieza ?? 16)
  const [historial, setHistorial] = useState<Accion[]>([])
  const [ocupado, setOcupado] = useState(false)
  const porCara = POR_CARA.includes(herr as TipoHallazgo)

  async function aplicar(pieza: number, cara: Cara | null) {
    if (!consultorio || ocupado) return
    setOcupado(true)
    try {
      if (herr === 'borrar') {
        const quitar = hallazgos.filter((h) => h.pieza === pieza && (cara === null || h.cara === null || h.cara === cara))
        if (quitar.length === 0) return
        await Promise.all(quitar.map((h) => eliminarHallazgo(h.id)))
        setHallazgos(hallazgos.filter((h) => !quitar.includes(h)))
        setHistorial([...historial, { tipo: 'quitar', h: quitar }])
        return
      }
      const caraFinal = porCara ? cara ?? 'oclusal' : null
      const existente = hallazgos.find((h) => h.pieza === pieza && h.tipo === herr && h.cara === caraFinal)
      if (existente) {
        await eliminarHallazgo(existente.id)
        setHallazgos(hallazgos.filter((h) => h.id !== existente.id))
        setHistorial([...historial, { tipo: 'quitar', h: [existente] }])
        return
      }
      // Una cara no puede tener caries y restauración a la vez: la nueva reemplaza a la anterior.
      const reemplazar = porCara ? hallazgos.filter((h) => h.pieza === pieza && h.cara === caraFinal && POR_CARA.includes(h.tipo)) : []
      await Promise.all(reemplazar.map((h) => eliminarHallazgo(h.id)))
      const nuevo = await agregarHallazgo(consultorio.id, { paciente_id: pacienteId, pieza, cara: caraFinal, tipo: herr, estado: estadoPorDefecto(herr, estadoElegido) })
      setHallazgos([...hallazgos.filter((h) => !reemplazar.includes(h)), nuevo])
      setHistorial([...historial, ...(reemplazar.length ? [{ tipo: 'quitar' as const, h: reemplazar }] : []), { tipo: 'agregar', h: nuevo }])
    } catch (e) {
      toastError(e)
    } finally {
      setOcupado(false)
    }
  }

  async function quitarUno(h: Hallazgo) {
    try {
      await eliminarHallazgo(h.id)
      setHallazgos(hallazgos.filter((x) => x.id !== h.id))
      setHistorial([...historial, { tipo: 'quitar', h: [h] }])
    } catch (e) { toastError(e) }
  }

  async function deshacer() {
    const ultima = historial.at(-1)
    if (!ultima || !consultorio) return
    try {
      if (ultima.tipo === 'agregar') {
        await eliminarHallazgo(ultima.h.id)
        setHallazgos(hallazgos.filter((h) => h.id !== ultima.h.id))
      } else {
        const restaurados = await Promise.all(ultima.h.map(({ id: _id, ...resto }) => agregarHallazgo(consultorio.id, resto)))
        setHallazgos([...hallazgos, ...restaurados])
      }
      setHistorial(historial.slice(0, -1))
      toast('Se deshizo el último cambio del odontograma')
    } catch (e) { toastError(e) }
  }

  function clicPieza(e: MouseEvent<HTMLButtonElement>, n: number) {
    setSel(n)
    const pos = (e.target as Element).getAttribute?.('data-pos') as Pos | null
    if (herr === 'borrar') { void aplicar(n, pos && e.detail !== 0 ? caraDe(n, pos) : null); return }
    if (!porCara) { void aplicar(n, null); return }
    // Herramienta por cara: con puntero sobre una cara se marca directo; si no, la pieza queda elegida en la vista ampliada.
    if (pos && e.detail !== 0) void aplicar(n, caraDe(n, pos))
  }

  const pieza = (n: number) => {
    const propios = hallazgos.filter((h) => h.pieza === n)
    const num = <span className={`text-xs font-bold tabular-nums ${propios.length ? 'text-tinta' : 'text-stone-600'}`}>{n}</span>
    return (
      <button key={n} type="button" aria-label={describirPieza(n, hallazgos)} aria-pressed={sel === n} onClick={(e) => clicPieza(e, n)}
        className={`flex w-[42px] shrink-0 flex-col items-center gap-1 rounded-2xl py-1.5 transition-colors duration-150 ${sel === n ? 'bg-bio-50 ring-2 ring-bio-600' : 'hover:bg-bio-50/70'}`}>
        {superior(n) && num}
        <motion.span key={propios.length} initial={{ scale: 0.86 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 18 }} className="flex flex-col items-center gap-1">
          {superior(n) ? <><Diente n={n} hs={propios} ancho={32} /><Caras n={n} hs={propios} size={28} /></> : <><Caras n={n} hs={propios} size={28} /><Diente n={n} hs={propios} ancho={32} /></>}
        </motion.span>
        {!superior(n) && num}
      </button>
    )
  }
  const fila = (der: number[], izq: number[]) => (
    <div className={`flex w-max ${der[0] < 30 ? 'items-end' : 'items-start'} gap-0.5 px-2`}>
      {der.map(pieza)}<span className="mx-1.5 w-px self-stretch bg-bio-200" aria-hidden="true" />{izq.map(pieza)}
    </div>
  )

  const propiosSel = hallazgos.filter((h) => h.pieza === sel)

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 font-semibold">1. Elige el hallazgo</legend>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap">
          {HERRAMIENTAS.map((h) => (
            <button key={h.id} type="button" aria-pressed={herr === h.id} onClick={() => setHerr(h.id)}
              className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full border py-1 pr-4 pl-2 text-left text-sm transition-colors duration-150 ${herr === h.id ? 'border-bio-700 bg-bio-50 ring-2 ring-bio-600' : 'border-bio-100 bg-white hover:border-bio-500'}`}>
              <Muestra tipo={h.id} />
              <span><span className="block font-semibold text-tinta">{h.texto}</span><span className="block text-xs text-stone-600">{h.ayuda}</span></span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        {['corona', 'endodoncia', 'sellante'].includes(herr) && (
          <div role="group" aria-label="Estado del hallazgo" className="grid grid-cols-2 gap-1 rounded-full bg-bio-50 p-1">
            {([['por_tratar', 'Por tratar', ROJO], ['realizado', 'Realizado', AZUL]] as const).map(([v, t, c]) => (
              <button key={v} type="button" aria-pressed={estadoElegido === v} onClick={() => setEstadoElegido(v)}
                className={`flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ${estadoElegido === v ? 'bg-white shadow-sm' : 'text-stone-700'}`}>
                <span className="size-3 rounded-full" style={{ background: c }} aria-hidden="true" /> {t}
              </button>
            ))}
          </div>
        )}
        <p className="text-sm text-stone-600">{porCara ? '2. Toca la cara en la pieza, o elige la pieza y marca la cara en la vista ampliada.' : '2. Toca la pieza para marcarla.'}</p>
        <button type="button" onClick={deshacer} disabled={historial.length === 0} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-bio-100 bg-white px-4 font-semibold disabled:opacity-50">
          <Undo2 className="size-4" aria-hidden="true" /> Deshacer
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <div role="group" aria-label="Arcada" className="mb-2 grid grid-cols-2 gap-1 rounded-full bg-bio-50 p-1 lg:hidden">
            {(['superior', 'inferior'] as const).map((a) => (
              <button key={a} type="button" aria-pressed={arcada === a} onClick={() => setArcada(a)}
                className={`min-h-11 rounded-full font-semibold ${arcada === a ? 'bg-white text-bio-900 shadow-sm' : 'text-stone-700'}`}>Arcada {a}</button>
            ))}
          </div>
          <div className={`overflow-x-auto rounded-3xl bg-lienzo py-3 ${ocupado ? 'opacity-80' : ''}`} aria-busy={ocupado}>
            <div className={`${arcada === 'superior' ? '' : 'hidden lg:block'} lg:mx-auto lg:w-max`}><p className="sr-only">Arcada superior</p>{fila(SUP_DER, SUP_IZQ)}</div>
            <div className="mx-6 my-2 hidden border-t-2 border-dashed border-bio-200 lg:block" aria-hidden="true" />
            <div className={`${arcada === 'inferior' ? '' : 'hidden lg:block'} lg:mx-auto lg:w-max`}><p className="sr-only">Arcada inferior</p>{fila(INF_DER, INF_IZQ)}</div>
          </div>
          <p className="mt-1 text-xs text-stone-600 lg:hidden">Desliza horizontalmente para ver todas las piezas.</p>
        </div>

        {/* Vista ampliada de la pieza elegida */}
        <section aria-labelledby="zoom-t" className="rounded-3xl bg-white p-4 ring-1 ring-bio-100">
          <AnimatePresence mode="wait">
            <motion.div key={sel} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.15 }}>
              <h3 id="zoom-t" className="text-lg font-semibold">Pieza {sel}</h3>
              <p className="text-sm text-stone-600 first-letter:uppercase">{tipoPieza(sel)} {LADO[cuadrante(sel)]}</p>
              <div className="mt-3 flex items-center justify-center gap-10 rounded-2xl bg-lienzo px-3 py-6">
                <Diente n={sel} hs={propiosSel} ancho={50} />
                <div className="relative">
                  <Caras n={sel} hs={propiosSel} size={112} onCara={(pos) => {
                    if (porCara || herr === 'borrar') void aplicar(sel, caraDe(sel, pos))
                    else void aplicar(sel, null)
                  }} />
                  <span className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 text-[11px] font-semibold text-stone-600">{nombreCara(sel, caraDe(sel, 'arriba'))}</span>
                  <span className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 text-[11px] font-semibold text-stone-600">{nombreCara(sel, caraDe(sel, 'abajo'))}</span>
                  <span className="pointer-events-none absolute top-1/2 -left-2 -translate-x-full -translate-y-1/2 text-[11px] font-semibold text-stone-600">{nombreCara(sel, caraDe(sel, 'izq'))}</span>
                  <span className="pointer-events-none absolute top-1/2 -right-2 translate-x-full -translate-y-1/2 text-[11px] font-semibold text-stone-600">{nombreCara(sel, caraDe(sel, 'der'))}</span>
                </div>
              </div>
              <ul className="mt-5 space-y-1.5" aria-label={`Hallazgos de la pieza ${sel}`}>
                {propiosSel.length === 0 && <li className="text-sm text-stone-600">Sin hallazgos.</li>}
                {propiosSel.map((h) => (
                  <li key={h.id} className="flex items-center gap-2 text-sm">
                    <span className="size-2.5 rounded-full" style={{ background: colorHallazgo(h) }} aria-hidden="true" />
                    <span className="flex-1 first-letter:uppercase">{NOMBRE[h.tipo]}{h.cara ? ` · cara ${nombreCara(sel, h.cara)}` : ''}</span>
                    <button type="button" onClick={() => quitarUno(h)} className="grid size-9 place-items-center rounded-full text-stone-600 hover:bg-coral-50 hover:text-coral-700" aria-label={`Quitar ${NOMBRE[h.tipo]}${h.cara ? ' ' + nombreCara(sel, h.cara) : ''} de la pieza ${sel}`}>
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </section>
      </div>

      <Leyenda />
    </div>
  )
}

function Muestra({ tipo }: { tipo: Herramienta }) {
  if (tipo === 'borrar') return <span className="grid size-8 place-items-center"><Eraser className="size-5 text-stone-700" aria-hidden="true" /></span>
  return (
    <svg width="32" height="32" viewBox="0 0 40 40" className="shrink-0" aria-hidden="true">
      {(tipo === 'caries' || tipo === 'restauracion') && (<>
        {SECTORES.map(([p, a1, a2]) => <path key={p} d={sector(20, 20, 7, 18, a1, a2)} fill="#fff" stroke={TRAZO} />)}
        <circle cx="20" cy="20" r="7" fill={tipo === 'caries' ? ROJO : AZUL} stroke={TRAZO} />
      </>)}
      {tipo === 'corona' && <circle cx="20" cy="20" r="14" fill="none" stroke={AZUL} strokeWidth="3.4" />}
      {tipo === 'endodoncia' && <path d="M14 6v28M26 6v28" stroke={ROJO} strokeWidth="3.4" strokeLinecap="round" />}
      {tipo === 'sellante' && <text x="20" y="27" textAnchor="middle" fontSize="20" fontWeight="800" fill={AZUL}>S</text>}
      {(tipo === 'ausente' || tipo === 'extraccion') && (
        <g stroke={tipo === 'ausente' ? AZUL : ROJO} strokeWidth="4" strokeLinecap="round"><path d="M8 8l24 24M32 8 8 32" /></g>
      )}
    </svg>
  )
}

function Leyenda() {
  return (
    <div className="rounded-3xl bg-lienzo p-4">
      <p className="font-semibold">Leyenda</p>
      <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-700">
        <span className="inline-flex items-center gap-1.5"><span className="size-3.5 rounded-full" style={{ background: ROJO }} aria-hidden="true" /> Rojo: por tratar</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3.5 rounded-full" style={{ background: AZUL }} aria-hidden="true" /> Azul: realizado</span>
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-2 text-sm text-stone-700 sm:grid-cols-4">
        {HERRAMIENTAS.filter((h) => h.id !== 'borrar').map((h) => <li key={h.id} className="flex items-center gap-2"><Muestra tipo={h.id} /> {h.texto}</li>)}
      </ul>
    </div>
  )
}
