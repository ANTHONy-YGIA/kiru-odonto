import { formatDistanceToNowStrict } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarPlus, Check, MessageCircle } from 'lucide-react'
import { abrirNuevaCita } from '../components/AppLayout'
import { Ilustracion } from '../components/Ilustraciones'
import { btn, Cargando, EncabezadoPagina, tarjeta, Vacio } from '../components/ui'
import { listarRecall, marcarRecallContactado } from '../data/repository'
import { diaRelativo } from '../lib/fechas'
import { useDatos } from '../lib/useDatos'
import { enlaceWhatsApp, mensajeRecall } from '../lib/whatsapp'
import { toastError, useSesion } from '../store/session'

export function Recall() {
  const consultorio = useSesion((s) => s.consultorio)
  const { datos, error, setDatos } = useDatos(() => listarRecall(), [])
  if (!consultorio) return null

  async function contactado(id: string, valor: boolean) {
    setDatos((datos ?? []).map((p) => p.id === id ? { ...p, recall_contactado_at: valor ? new Date().toISOString() : null } : p))
    try { await marcarRecallContactado(id, valor) } catch (e) { toastError(e) }
  }

  return (
    <div>
      <EncabezadoPagina titulo="Recall" subtitulo="Pacientes con su último control hace más de 6 meses y sin cita próxima" />
      {error && <p role="alert" className="text-coral-700">{error}</p>}
      {!datos ? <Cargando /> : datos.length === 0 ? (
        <Vacio icono={<Ilustracion nombre="alDia" />} titulo="Todos al día" texto="Ningún paciente tiene su control pendiente." />
      ) : (
        <ul className="space-y-3">
          {datos.map((p) => (
            <li key={p.id} className={`${tarjeta} p-4 ${p.recall_contactado_at ? 'opacity-75' : ''}`}>
              <p className="font-semibold text-tinta">{p.nombres} {p.apellidos}</p>
              <p className="text-sm text-stone-600">Último control hace {p.ultimo_control ? formatDistanceToNowStrict(new Date(p.ultimo_control + 'T12:00:00'), { locale: es }) : '—'}</p>
              {p.recall_contactado_at && <p className="text-sm font-medium text-emerald-800">Contactado {diaRelativo(p.recall_contactado_at)}</p>}
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <a className={btn.whatsapp} target="_blank" rel="noopener" href={enlaceWhatsApp(p.celular, mensajeRecall(p, consultorio), consultorio.es_demo)}
                  onClick={() => { if (!p.recall_contactado_at) void contactado(p.id, true) }}>
                  <MessageCircle className="size-5" aria-hidden="true" /> Invitar a control
                </a>
                <button type="button" className={btn.secundario} aria-pressed={!!p.recall_contactado_at} onClick={() => contactado(p.id, !p.recall_contactado_at)}>
                  <Check className="size-5" aria-hidden="true" /> {p.recall_contactado_at ? 'Contactado' : 'Marcar contactado'}
                </button>
                <button type="button" className={btn.secundario} onClick={() => abrirNuevaCita({ pacienteId: p.id })}><CalendarPlus className="size-5" aria-hidden="true" /> Agendar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
