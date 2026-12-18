import { addDays, startOfDay } from 'date-fns'
import { motion } from 'framer-motion'
import { Bell, CalendarX2, CheckCircle2, CircleDashed, Globe, Mail, MessageCircle, XCircle } from 'lucide-react'
import { useState } from 'react'
import { EstadoBadge } from '../components/EstadoCita'
import { Ilustracion } from '../components/Ilustraciones'
import { avisarCambios } from '../components/NuevaCita'
import { AlertaMedica, btn, Cargando, Contador, Dialogo, EncabezadoPagina, tarjeta, Vacio, cascada } from '../components/ui'
import { cambiarEstadoCita, listarCitas, recordatoriosDe, tokenRespuestaManual } from '../data/repository'
import { capitalizar, fechaLarga, hora } from '../lib/fechas'
import { useDatos } from '../lib/useDatos'
import { enlaceWhatsApp, mensajeRecordatorio } from '../lib/whatsapp'
import { toast, toastError, useSesion } from '../store/session'
import type { Cita, EstadoCita, Recordatorio } from '../types'

const CANAL = { correo: ['Correo', Mail], push: ['Notificación', Bell], whatsapp: ['WhatsApp', MessageCircle] } as const

/** Estado del recordatorio automático de cada cita: enviado, confirmado o sin respuesta. */
export function Confirmaciones() {
  const consultorio = useSesion((s) => s.consultorio)
  const [dia, setDia] = useState<'manana' | 'hoy'>('manana')
  const base = startOfDay(new Date())
  const fecha = dia === 'manana' ? addDays(base, 1) : base
  const { datos, error } = useDatos(async () => {
    const citas = (await listarCitas(fecha, addDays(fecha, 1))).filter((c) => c.estado !== 'atendida' && c.estado !== 'no_asistio')
    return { citas, recs: await recordatoriosDe(citas.map((c) => c.id)) }
  }, [dia], { realtime: true })
  const [cancelar, setCancelar] = useState<Cita | null>(null)
  if (!consultorio) return null

  const citas = datos?.citas ?? []
  const recs = datos?.recs ?? []
  const activas = citas.filter((c) => c.estado !== 'cancelada')
  const enviados = activas.filter((c) => recs.some((r) => r.cita_id === c.id && r.estado === 'enviado')).length
  const confirmadas = activas.filter((c) => c.estado === 'confirmada').length
  const sinRespuesta = activas.filter((c) => c.estado === 'por_confirmar').length

  async function marcar(c: Cita, estado: EstadoCita) {
    const anterior = c.estado
    try {
      await cambiarEstadoCita(c.id, estado)
      avisarCambios()
      toast(estado === 'confirmada' ? `${c.paciente?.nombres.split(' ')[0]} confirmó su cita` : `Cita cancelada: las ${hora(c.inicio)} quedaron libres`, {
        deshacer: () => cambiarEstadoCita(c.id, anterior).then(avisarCambios).catch(toastError),
      })
    } catch (e) { toastError(e) }
  }

  async function whatsapp(c: Cita) {
    const ventana = window.open('', '_blank') // se abre dentro del gesto del usuario para que no la bloqueen
    try {
      const token = consultorio!.es_demo ? undefined : await tokenRespuestaManual(c.id)
      const url = enlaceWhatsApp(c.paciente?.celular ?? '', mensajeRecordatorio(c, consultorio!, token), consultorio!.es_demo)
      if (ventana) ventana.location.href = url; else window.location.href = url
      avisarCambios()
    } catch (e) { ventana?.close(); toastError(e) }
  }

  return (
    <div>
      <EncabezadoPagina titulo="Confirmaciones" subtitulo={`${capitalizar(fechaLarga(fecha))} · los recordatorios se envían solos 24 h antes y la mañana de la cita`}
        accion={
          <div role="group" aria-label="Día" className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 shadow-[var(--shadow-soft)]">
            {([['manana', 'Mañana'], ['hoy', 'Hoy']] as const).map(([v, t]) => (
              <button key={v} type="button" aria-pressed={dia === v} onClick={() => setDia(v)}
                className={`relative min-h-11 rounded-full px-5 font-semibold ${dia === v ? 'text-white' : 'text-stone-600'}`}>
                {dia === v && <motion.span layoutId="dia-conf" className="absolute inset-0 rounded-full bg-bio-900" />}
                <span className="relative">{t}</span>
              </button>
            ))}
          </div>
        } />

      <section aria-label="Resumen" className="mb-5 grid grid-cols-3 gap-3">
        {([['Recordatorio enviado', enviados, Mail], ['Confirmadas', confirmadas, CheckCircle2], ['Sin respuesta', sinRespuesta, CircleDashed]] as const).map(([t, n, I]) => (
          <div key={t} className={`${tarjeta} p-4`}>
            <I className="size-5 text-bio-700" aria-hidden="true" />
            <p className="mt-1 font-display text-3xl font-semibold"><Contador valor={n} /></p>
            <p className="text-sm text-stone-600">{t}</p>
          </div>
        ))}
      </section>

      {error && <p role="alert" className="text-coral-700">{error}</p>}
      {!datos ? <Cargando /> : citas.length === 0 ? (
        <Vacio icono={<Ilustracion nombre="alDia" />} titulo="Nada por confirmar" texto={`No hay citas ${dia === 'manana' ? 'para mañana' : 'pendientes hoy'}.`} />
      ) : (
        <motion.ul className="space-y-3" variants={cascada.contenedor} initial="hidden" animate="show">
          {citas.map((c) => {
            const propios = recs.filter((r) => r.cita_id === c.id)
            return (
              <motion.li key={c.id} variants={cascada.item} className={`${tarjeta} p-4 sm:p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold">{hora(c.inicio)} · {c.paciente?.nombres} {c.paciente?.apellidos}</p>
                    <p className="text-sm text-stone-600">{c.motivo} · {c.duracion_min} min{c.origen === 'paciente' && <span className="ml-1 inline-flex items-center gap-1"> · <Globe className="size-3.5" aria-hidden="true" /> Pedida por el paciente en la web</span>}</p>
                  </div>
                  <EstadoBadge estado={c.estado} />
                </div>
                {c.paciente && <div className="mt-2"><AlertaMedica alergias={c.paciente.alergias} antecedentes={c.paciente.antecedentes} compacta /></div>}
                <EstadoRecordatorio cita={c} recs={propios} />
                {c.estado !== 'cancelada' && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <button type="button" className={btn.secundario} disabled={c.estado === 'confirmada'} onClick={() => marcar(c, 'confirmada')}>
                      <CheckCircle2 className="size-5" aria-hidden="true" /> Confirmó por teléfono
                    </button>
                    <button type="button" className={`${btn.secundario} text-coral-700`} onClick={() => setCancelar(c)}>
                      <CalendarX2 className="size-5" aria-hidden="true" /> No podrá venir
                    </button>
                    <button type="button" className={btn.fantasma} onClick={() => whatsapp(c)}>
                      <MessageCircle className="size-5" aria-hidden="true" /> WhatsApp (opcional)
                    </button>
                  </div>
                )}
              </motion.li>
            )
          })}
        </motion.ul>
      )}

      <Dialogo abierto={!!cancelar} onCerrar={() => setCancelar(null)} titulo="¿Cancelar esta cita?">
        {cancelar && (<>
          <p className="text-stone-700">La cita de <b>{cancelar.paciente?.nombres} {cancelar.paciente?.apellidos}</b> a las <b>{hora(cancelar.inicio)}</b> se cancelará y el horario quedará libre al instante.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="button" className={btn.peligro} onClick={() => { void marcar(cancelar, 'cancelada'); setCancelar(null) }}>Sí, cancelar cita</button>
            <button type="button" className={btn.secundario} onClick={() => setCancelar(null)}>No, mantenerla</button>
          </div>
        </>)}
      </Dialogo>
    </div>
  )
}

function EstadoRecordatorio({ cita, recs }: { cita: Cita; recs: Recordatorio[] }) {
  const respuesta = cita.respuesta === 'asistire'
    ? { t: `Respondió "Asistiré"${cita.respuesta_at ? ` a las ${hora(cita.respuesta_at)}` : ''}`, c: 'text-bio-800', I: CheckCircle2 }
    : cita.respuesta === 'no_ire'
      ? { t: `Respondió "No podré ir"${cita.respuesta_at ? ` a las ${hora(cita.respuesta_at)}` : ''}: el horario quedó libre`, c: 'text-coral-700', I: XCircle }
      : recs.some((r) => r.estado === 'enviado')
        ? { t: 'Sin respuesta todavía', c: 'text-amber-800', I: CircleDashed }
        : { t: 'Recordatorio programado: se enviará solo', c: 'text-stone-600', I: CircleDashed }
  return (
    <div className="mt-3 rounded-2xl bg-lienzo p-3">
      <p className={`flex items-center gap-1.5 text-sm font-semibold ${respuesta.c}`}><respuesta.I className="size-4" aria-hidden="true" /> {respuesta.t}</p>
      {recs.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Recordatorios enviados">
          {recs.map((r) => {
            const [nombre, Icono] = CANAL[r.canal]
            const txt = r.estado === 'enviado' ? `enviado ${hora(r.created_at)}` : r.estado === 'omitido' ? `no enviado: ${r.detalle.charAt(0).toLowerCase()}${r.detalle.slice(1)}` : 'error al enviar'
            return (
              <li key={r.id} title={r.detalle} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${r.estado === 'enviado' ? 'bg-bio-100 text-bio-900' : r.estado === 'omitido' ? 'bg-stone-200 text-stone-700' : 'bg-coral-100 text-coral-800'}`}>
                <Icono className="size-3.5" aria-hidden="true" /> {nombre} {r.tipo === '24h' ? '(24 h antes)' : r.tipo === 'manana' ? '(mañana de la cita)' : ''}: {txt}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
