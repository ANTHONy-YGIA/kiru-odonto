import { addDays, startOfDay } from 'date-fns'
import { CalendarX2, CheckCircle2, MessageCircle } from 'lucide-react'
import { EstadoBadge } from '../components/EstadoCita'
import { Ilustracion } from '../components/Ilustraciones'
import { avisarCambios } from '../components/NuevaCita'
import { AlertaMedica, btn, Cargando, EncabezadoPagina, tarjeta, Vacio } from '../components/ui'
import { cambiarEstadoCita, listarCitas, marcarRecordatorio } from '../data/repository'
import { capitalizar, fechaLarga, hora } from '../lib/fechas'
import { useDatos } from '../lib/useDatos'
import { enlaceWhatsApp, mensajeRecordatorio } from '../lib/whatsapp'
import { toast, toastError, useSesion } from '../store/session'
import type { Cita, EstadoCita } from '../types'

export function Confirmaciones() {
  const consultorio = useSesion((s) => s.consultorio)
  const manana = addDays(startOfDay(new Date()), 1)
  const { datos, error, setDatos } = useDatos(() => listarCitas(manana, addDays(manana, 1)), [], { realtime: true })
  if (!consultorio) return null

  const lista = (datos ?? []).filter((c) => c.estado !== 'cancelada' && c.estado !== 'atendida')
  const pendientes = lista.filter((c) => c.estado === 'por_confirmar').length

  function enviar(c: Cita) {
    window.open(enlaceWhatsApp(c.paciente?.celular ?? '', mensajeRecordatorio(c, consultorio!), consultorio!.es_demo), '_blank', 'noopener')
    const ahora = new Date().toISOString()
    setDatos((datos ?? []).map((x) => x.id === c.id ? { ...x, recordatorio_at: ahora } : x))
    marcarRecordatorio(c.id).catch(toastError)
  }

  async function marcar(c: Cita, estado: EstadoCita) {
    const anterior = c.estado
    setDatos((datos ?? []).map((x) => x.id === c.id ? { ...x, estado } : x))
    try {
      await cambiarEstadoCita(c.id, estado)
      avisarCambios()
      toast(estado === 'confirmada' ? `${c.paciente?.nombres.split(' ')[0]} confirmó su cita` : `Cita cancelada: el horario de las ${hora(c.inicio)} quedó libre`, {
        deshacer: () => cambiarEstadoCita(c.id, anterior).then(avisarCambios).catch(toastError),
      })
    } catch (e) { toastError(e) }
  }

  return (
    <div>
      <EncabezadoPagina titulo="Confirmaciones" subtitulo={`${capitalizar(fechaLarga(manana))} · ${pendientes} por confirmar`} />
      {error && <p role="alert" className="text-coral-700">{error}</p>}
      {!datos ? <Cargando /> : lista.length === 0 ? (
        <Vacio icono={<Ilustracion nombre="alDia" />} titulo="Nada por confirmar" texto="No hay citas para mañana. Puedes revisar la lista de espera." />
      ) : (
        <ul className="space-y-3">
          {lista.map((c) => (
            <li key={c.id} className={`${tarjeta} p-4`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-bold">{hora(c.inicio)} · {c.paciente?.nombres} {c.paciente?.apellidos}</p>
                  <p className="text-sm text-stone-600">{c.motivo} · {c.duracion_min} min</p>
                </div>
                <EstadoBadge estado={c.estado} />
              </div>
              {c.paciente && <div className="mt-2"><AlertaMedica alergias={c.paciente.alergias} antecedentes={c.paciente.antecedentes} compacta /></div>}
              {c.recordatorio_at && <p className="mt-2 text-sm font-medium text-emerald-800">Recordatorio enviado a las {hora(c.recordatorio_at)}</p>}
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <button type="button" className={btn.whatsapp} onClick={() => enviar(c)}>
                  <MessageCircle className="size-5" aria-hidden="true" /> {c.recordatorio_at ? 'Reenviar' : 'Enviar por WhatsApp'}
                </button>
                <button type="button" className={btn.secundario} disabled={c.estado === 'confirmada'} onClick={() => marcar(c, 'confirmada')}>
                  <CheckCircle2 className="size-5" aria-hidden="true" /> Confirmó
                </button>
                <button type="button" className={`${btn.secundario} text-coral-700`} onClick={() => marcar(c, 'cancelada')}>
                  <CalendarX2 className="size-5" aria-hidden="true" /> No podrá venir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
