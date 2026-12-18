import { Eraser, Undo2 } from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { agregarHallazgo, eliminarHallazgo } from '../data/repository'
import { toast, toastError, useSesion } from '../store/session'
import type { Cara, EstadoHallazgo, Hallazgo, TipoHallazgo } from '../types'

const SUP_DER = [18, 17, 16, 15, 14, 13, 12, 11]
const SUP_IZQ = [21, 22, 23, 24, 25, 26, 27, 28]
const INF_DER = [48, 47, 46, 45, 44, 43, 42, 41]
const INF_IZQ = [31, 32, 33, 34, 35, 36, 37, 38]

const ROJO = '#dc2626'
const AZUL = '#1d4ed8'

type Herramienta = TipoHallazgo | 'borrar'
const POR_CARA: TipoHallazgo[] = ['caries', 'restauracion']

const HERRAMIENTAS: { id: Herramienta; texto: string; ayuda: string }[] = [
  { id: 'caries', texto: 'Caries', ayuda: 'Por cara · rojo' },
  { id: 'restauracion', texto: 'Restauración', ayuda: 'Por cara · azul' },
  { id: 'ausente', texto: 'Ausente', ayuda: 'X azul' },
  { id: 'extraccion', texto: 'Extracción indicada', ayuda: 'X roja' },
  { id: 'corona', texto: 'Corona', ayuda: 'Círculo' },
  { id: 'endodoncia', texto: 'Endodoncia', ayuda: 'Línea vertical' },
  { id: 'sellante', texto: 'Sellante', ayuda: 'Letra S' },
  { id: 'borrar', texto: 'Borrar', ayuda: 'Quita hallazgos' },
]

const NOMBRE: Record<TipoHallazgo, string> = {
  caries: 'caries', restauracion: 'restauración', ausente: 'ausente', extraccion: 'extracción indicada',
  corona: 'corona', endodoncia: 'endodoncia', sellante: 'sellante',
}

// Estado fijo según la convención: rojo = por tratar, azul = realizado.
function estadoPorDefecto(t: TipoHallazgo, elegido: EstadoHallazgo): EstadoHallazgo {
  if (t === 'caries' || t === 'extraccion') return 'por_tratar'
  if (t === 'restauracion' || t === 'ausente') return 'realizado'
  return elegido
}

const cuadrante = (pieza: number) => Math.floor(pieza / 10)
const superior = (pieza: number) => cuadrante(pieza) <= 2
const anterior = (pieza: number) => pieza % 10 <= 3

/** Traduce la posición dibujada (arriba/abajo/izq/der/centro) a la cara anatómica. */
function caraDe(pieza: number, pos: 'arriba' | 'abajo' | 'izq' | 'der' | 'centro'): Cara {
  if (pos === 'centro') return 'oclusal'
  if (pos === 'arriba') return superior(pieza) ? 'vestibular' : 'lingual'
  if (pos === 'abajo') return superior(pieza) ? 'lingual' : 'vestibular'
  const ladoDerechoPaciente = cuadrante(pieza) === 1 || cuadrante(pieza) === 4 // a la izquierda de la pantalla
  if (pos === 'der') return ladoDerechoPaciente ? 'mesial' : 'distal'
  return ladoDerechoPaciente ? 'distal' : 'mesial'
}

function nombreCara(pieza: number, c: Cara) {
  if (c === 'lingual') return superior(pieza) ? 'palatina' : 'lingual'
  if (c === 'oclusal') return anterior(pieza) ? 'incisal' : 'oclusal'
  return c
}

export function describirPieza(pieza: number, hs: Hallazgo[]) {
  const propios = hs.filter((h) => h.pieza === pieza)
  if (propios.length === 0) return `Pieza ${pieza}: sana`
  return `Pieza ${pieza}: ` + propios.map((h) =>
    `${NOMBRE[h.tipo]}${h.cara ? ' ' + nombreCara(pieza, h.cara) : ''}${['corona', 'endodoncia', 'sellante'].includes(h.tipo) ? (h.estado === 'realizado' ? ' realizada' : ' por tratar') : ''}`,
  ).join(', ')
}

type Accion = { tipo: 'agregar'; h: Hallazgo } | { tipo: 'quitar'; h: Hallazgo[] }

export function Odontograma({ pacienteId, hallazgos, setHallazgos }: {
  pacienteId: string; hallazgos: Hallazgo[]; setHallazgos: (h: Hallazgo[]) => void
}) {
  const consultorio = useSesion((s) => s.consultorio)
  const [herr, setHerr] = useState<Herramienta>('caries')
  const [estadoElegido, setEstadoElegido] = useState<EstadoHallazgo>('por_tratar')
  const [caraTeclado, setCaraTeclado] = useState<Cara>('oclusal')
  const [arcada, setArcada] = useState<'superior' | 'inferior'>('superior')
  const [historial, setHistorial] = useState<Accion[]>([])
  const [ocupado, setOcupado] = useState(false)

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
      const porCara = POR_CARA.includes(herr)
      const caraFinal = porCara ? cara ?? caraTeclado : null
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
      const nuevo = await agregarHallazgo(consultorio.id, {
        paciente_id: pacienteId, pieza, cara: caraFinal, tipo: herr, estado: estadoPorDefecto(herr, estadoElegido),
      })
      setHallazgos([...hallazgos.filter((h) => !reemplazar.includes(h)), nuevo])
      setHistorial([...historial, ...(reemplazar.length ? [{ tipo: 'quitar' as const, h: reemplazar }] : []), { tipo: 'agregar', h: nuevo }])
    } catch (e) {
      toastError(e)
    } finally {
      setOcupado(false)
    }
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
    } catch (e) {
      toastError(e)
    }
  }

  function clicPieza(e: MouseEvent<HTMLButtonElement>, pieza: number) {
    // Con mouse/toque se usa la cara tocada; con teclado (detail = 0) se usa la cara elegida en la paleta.
    const pos = (e.target as Element).getAttribute?.('data-pos') as Parameters<typeof caraDe>[1] | null
    const cara = e.detail === 0 || !pos ? null : caraDe(pieza, pos)
    void aplicar(pieza, cara)
  }

  const estadoAplica = ['corona', 'endodoncia', 'sellante'].includes(herr)
  const porCara = POR_CARA.includes(herr as TipoHallazgo)

  const fila = (der: number[], izq: number[], sup: boolean) => (
    <div className="flex w-max items-start gap-1 px-1">
      {der.map((p) => <Pieza key={p} pieza={p} sup={sup} hs={hallazgos} onClick={clicPieza} />)}
      <div className="mx-1 w-px self-stretch bg-stone-300" aria-hidden="true" />
      {izq.map((p) => <Pieza key={p} pieza={p} sup={sup} hs={hallazgos} onClick={clicPieza} />)}
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Paleta: primero se elige el hallazgo, luego se toca la pieza */}
      <fieldset>
        <legend className="mb-2 font-semibold text-stone-800">1. Elige el hallazgo</legend>
        <div className="flex flex-wrap gap-2">
          {HERRAMIENTAS.map((h) => (
            <button key={h.id} type="button" aria-pressed={herr === h.id} onClick={() => setHerr(h.id)}
              className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 text-left text-sm transition-colors duration-150 ${herr === h.id ? 'border-brand-700 bg-brand-50 ring-2 ring-brand-600' : 'border-stone-300 bg-white hover:border-brand-600'}`}>
              <Muestra tipo={h.id} />
              <span><span className="block font-semibold text-stone-900">{h.texto}</span><span className="block text-xs text-stone-600">{h.ayuda}</span></span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-end gap-4">
        {estadoAplica && (
          <div role="group" aria-label="Estado del hallazgo" className="grid grid-cols-2 gap-1 rounded-xl bg-stone-200/70 p-1">
            {([['por_tratar', 'Por tratar', ROJO], ['realizado', 'Realizado', AZUL]] as const).map(([v, t, c]) => (
              <button key={v} type="button" aria-pressed={estadoElegido === v} onClick={() => setEstadoElegido(v)}
                className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${estadoElegido === v ? 'bg-white shadow-sm' : 'text-stone-700'}`}>
                <span className="size-3 rounded-full" style={{ background: c }} aria-hidden="true" /> {t}
              </button>
            ))}
          </div>
        )}
        {porCara && (
          <label className="text-sm text-stone-700">
            <span className="block">Cara al usar el teclado</span>
            <select value={caraTeclado} onChange={(e) => setCaraTeclado(e.target.value as Cara)} className="mt-1 min-h-11 rounded-xl border border-stone-300 bg-white px-3">
              <option value="oclusal">Oclusal / incisal</option>
              <option value="vestibular">Vestibular</option>
              <option value="lingual">Lingual / palatina</option>
              <option value="mesial">Mesial</option>
              <option value="distal">Distal</option>
            </select>
          </label>
        )}
        <button type="button" onClick={deshacer} disabled={historial.length === 0} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 font-semibold disabled:opacity-50">
          <Undo2 className="size-4" aria-hidden="true" /> Deshacer
        </button>
      </div>

      <div>
        <p className="mb-2 font-semibold text-stone-800">2. Toca {porCara ? 'la cara de la pieza' : 'la pieza'}</p>
        <div role="group" aria-label="Arcada" className="mb-2 grid grid-cols-2 gap-1 rounded-xl bg-stone-200/70 p-1 lg:hidden">
          {(['superior', 'inferior'] as const).map((a) => (
            <button key={a} type="button" aria-pressed={arcada === a} onClick={() => setArcada(a)}
              className={`min-h-11 rounded-lg font-semibold capitalize ${arcada === a ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-700'}`}>Arcada {a}</button>
          ))}
        </div>
        <div className={`overflow-x-auto rounded-2xl border border-stone-200 bg-white py-3 ${ocupado ? 'opacity-70' : ''}`} aria-busy={ocupado}>
          <div className={arcada === 'superior' ? '' : 'hidden lg:block'}>
            <p className="sr-only">Arcada superior</p>
            {fila(SUP_DER, SUP_IZQ, true)}
          </div>
          <div className="mx-4 my-2 hidden border-t border-dashed border-stone-300 lg:block" aria-hidden="true" />
          <div className={arcada === 'inferior' ? '' : 'hidden lg:block'}>
            <p className="sr-only">Arcada inferior</p>
            {fila(INF_DER, INF_IZQ, false)}
          </div>
        </div>
        <p className="mt-1 text-xs text-stone-500 lg:hidden">Desliza horizontalmente para ver todas las piezas.</p>
      </div>

      <Leyenda />
    </div>
  )
}

function Pieza({ pieza, sup, hs, onClick }: { pieza: number; sup: boolean; hs: Hallazgo[]; onClick: (e: MouseEvent<HTMLButtonElement>, p: number) => void }) {
  const propios = hs.filter((h) => h.pieza === pieza)
  const colorCara = (pos: 'arriba' | 'abajo' | 'izq' | 'der' | 'centro') => {
    const h = propios.find((x) => x.cara === caraDe(pieza, pos))
    if (!h) return '#ffffff'
    return h.tipo === 'caries' ? ROJO : AZUL
  }
  const entera = (t: TipoHallazgo) => propios.find((h) => h.tipo === t && h.cara === null)
  const col = (h?: Hallazgo) => (h?.estado === 'realizado' ? AZUL : ROJO)
  const ausente = entera('ausente'), extraccion = entera('extraccion'), corona = entera('corona'), endo = entera('endodoncia'), sell = entera('sellante')
  const etiqueta = describirPieza(pieza, hs)
  const numero = <span className={`block text-center text-xs font-bold ${propios.length ? 'text-stone-900' : 'text-stone-500'}`}>{pieza}</span>

  return (
    <button type="button" aria-label={etiqueta} title={etiqueta} onClick={(e) => onClick(e, pieza)}
      className="group flex w-11 shrink-0 flex-col items-center gap-0.5 rounded-lg p-0.5 hover:bg-brand-50">
      {sup && numero}
      <svg viewBox="-2 -2 44 44" className="size-10" aria-hidden="true">
        <g stroke="#78716c" strokeWidth="1.2" className="transition-colors">
          <polygon data-pos="arriba" points="0,0 40,0 28,12 12,12" fill={colorCara('arriba')} />
          <polygon data-pos="abajo" points="0,40 40,40 28,28 12,28" fill={colorCara('abajo')} />
          <polygon data-pos="izq" points="0,0 12,12 12,28 0,40" fill={colorCara('izq')} />
          <polygon data-pos="der" points="40,0 28,12 28,28 40,40" fill={colorCara('der')} />
          <rect data-pos="centro" x="12" y="12" width="16" height="16" fill={colorCara('centro')} />
        </g>
        {corona && <circle cx="20" cy="20" r="19" fill="none" stroke={col(corona)} strokeWidth="3" pointerEvents="none" />}
        {endo && <line x1="20" y1="-2" x2="20" y2="42" stroke={col(endo)} strokeWidth="3.5" pointerEvents="none" />}
        {sell && <text x="20" y="25" textAnchor="middle" fontSize="14" fontWeight="800" fill={col(sell)} pointerEvents="none">S</text>}
        {(ausente || extraccion) && (
          <g stroke={ausente ? AZUL : ROJO} strokeWidth="4" strokeLinecap="round" pointerEvents="none">
            <line x1="2" y1="2" x2="38" y2="38" /><line x1="38" y1="2" x2="2" y2="38" />
          </g>
        )}
      </svg>
      {!sup && numero}
    </button>
  )
}

function Muestra({ tipo }: { tipo: Herramienta }) {
  if (tipo === 'borrar') return <Eraser className="size-6 text-stone-700" aria-hidden="true" />
  return (
    <svg viewBox="-2 -2 44 44" className="size-7 shrink-0" aria-hidden="true">
      <rect x="0" y="0" width="40" height="40" fill="#fff" stroke="#a8a29e" strokeWidth="1.5" />
      {tipo === 'caries' && <rect x="12" y="12" width="16" height="16" fill={ROJO} />}
      {tipo === 'restauracion' && <rect x="12" y="12" width="16" height="16" fill={AZUL} />}
      {tipo === 'corona' && <circle cx="20" cy="20" r="18" fill="none" stroke={AZUL} strokeWidth="3.5" />}
      {tipo === 'endodoncia' && <line x1="20" y1="0" x2="20" y2="40" stroke={ROJO} strokeWidth="4" />}
      {tipo === 'sellante' && <text x="20" y="27" textAnchor="middle" fontSize="20" fontWeight="800" fill={AZUL}>S</text>}
      {(tipo === 'ausente' || tipo === 'extraccion') && (
        <g stroke={tipo === 'ausente' ? AZUL : ROJO} strokeWidth="4.5" strokeLinecap="round">
          <line x1="4" y1="4" x2="36" y2="36" /><line x1="36" y1="4" x2="4" y2="36" />
        </g>
      )}
    </svg>
  )
}

function Leyenda() {
  return (
    <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
      <p className="font-semibold text-stone-800">Leyenda</p>
      <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-700">
        <span className="inline-flex items-center gap-1.5"><span className="size-3.5 rounded-sm" style={{ background: ROJO }} aria-hidden="true" /> Rojo: por tratar</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3.5 rounded-sm" style={{ background: AZUL }} aria-hidden="true" /> Azul: realizado</span>
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-2 text-sm text-stone-700 sm:grid-cols-4">
        {HERRAMIENTAS.filter((h) => h.id !== 'borrar').map((h) => (
          <li key={h.id} className="flex items-center gap-2"><Muestra tipo={h.id} /> {h.texto}</li>
        ))}
      </ul>
    </div>
  )
}
