import { Ban, CalendarCheck, CheckCircle2, FileText, MessageCircle, UserX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cambiarEstadoCita, listarEspera, marcarAvisado, marcarRecordatorio } from '../data/repository'
import { recordarPorWhatsApp } from '../lib/recordar'
import { capitalizar, fechaLarga, hora } from '../lib/fechas'
import { enlaceWhatsApp, mensajeEspacioLibre } from '../lib/whatsapp'
import { toast, toastError, useSesion } from '../store/session'
import type { Cita, EnEspera, EstadoCita } from '../types'
import { EstadoBadge, ESTADOS } from './EstadoCita'
import { avisarCambios } from './NuevaCita'
import { AlertaMedica, btn, Dialogo } from './ui'

export function DetalleCita({ cita, onCerrar }: { cita: Cita | null; onCerrar: () => void }) {
  const consultorio = useSesion((s) => s.consultorio)
  const [confirmarCancelar, setConfirmarCancelar] = useState(false)
  const [espera, setEspera] = useState<EnEspera[] | null>(null)
  const [estado, setEstado] = useState<EstadoCita | null>(null)

  useEffect(() => { setConfirmarCancelar(false); setEspera(null); setEstado(cita?.estado ?? null) }, [cita])

  if (!consultorio) return null
  const p = cita?.paciente
  const futura = cita ? new Date(cita.inicio).getTime() > Date.now() : false

  async function cambiar(nuevo: EstadoCita) {
    if (!cita || !estado) return
    const anterior = estado
    try {
      await cambiarEstadoCita(cita.id, nuevo)
      setEstado(nuevo)
      avisarCambios()
      toast(`Cita marcada como "${ESTADOS[nuevo].texto}"`, {
        deshacer: () => { cambiarEstadoCita(cita.id, anterior).then(() => { setEstado(anterior); avisarCambios() }).catch(toastError) },
      })
      if (nuevo === 'cancelada') {
        setConfirmarCancelar(false)
        setEspera(await listarEspera())
      }
    } catch (e) {
      toastError(e)
    }
  }

  function recordar() {
    if (!cita || !consultorio) return
    recordarPorWhatsApp(cita, consultorio).then(() => marcarRecordatorio(cita.id)).then(() => { toast('Recordatorio abierto en WhatsApp'); avisarCambios() }).catch(toastError)
  }

  return (
    <Dialogo abierto={cita !== null} onCerrar={onCerrar} titulo="Detalle de la cita">
      {cita && p && estado && (
        <div className="space-y-4">
          <div>
            <p className="font-display text-2xl font-semibold text-tinta">{p.nombres} {p.apellidos}</p>
            <p className="text-stone-700">{capitalizar(fechaLarga(cita.inicio))} · {hora(cita.inicio)} · {cita.duracion_min} min</p>
            <p className="text-stone-700">{cita.motivo}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <EstadoBadge estado={estado} />
              {cita.recordatorio_at && <span className="text-sm text-stone-600">WhatsApp enviado a las {hora(cita.recordatorio_at)}</span>}
            </div>
            <p className="mt-2 text-sm text-stone-700">
              {cita.origen === 'paciente' ? 'Pedida por el paciente desde la web.' : 'Registrada por el consultorio.'}
              {cita.respuesta === 'asistire' && ' Respondió al recordatorio: asistirá.'}
              {cita.respuesta === 'no_ire' && ' Respondió al recordatorio: no podrá ir.'}
            </p>
            {cita.nota && <p className="mt-2 text-sm text-stone-600">{cita.nota}</p>}
          </div>
          <AlertaMedica alergias={p.alergias} antecedentes={p.antecedentes} />

          {espera !== null ? (
            <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
              <p className="font-semibold text-brand-900">El horario de las {hora(cita.inicio)} quedó libre.</p>
              {espera.length === 0 ? <p className="text-sm text-stone-700">No hay pacientes en la lista de espera.</p> : (
                <>
                  <p className="mb-2 text-sm text-stone-700">Avisa a alguien de la lista de espera:</p>
                  <ul className="space-y-2">
                    {espera.map((e) => e.paciente && (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm"><b>{e.paciente.nombres} {e.paciente.apellidos}</b> · {e.motivo}</span>
                        <a className={`${btn.whatsapp} min-h-11 text-sm`} target="_blank" rel="noopener"
                          href={enlaceWhatsApp(e.paciente.celular, mensajeEspacioLibre(e.paciente, new Date(cita.inicio), consultorio), consultorio.es_demo)}
                          onClick={() => { marcarAvisado(e.id).then(avisarCambios).catch(toastError) }}>
                          <MessageCircle className="size-4" aria-hidden="true" /> Avisar a {e.paciente.nombres.split(' ')[0]}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : confirmarCancelar ? (
            <div role="alertdialog" aria-labelledby="cancelar-titulo" className="rounded-xl border border-coral-200 bg-coral-50 p-4">
              <p id="cancelar-titulo" className="font-semibold text-coral-800">¿Cancelar esta cita?</p>
              <p className="text-sm text-stone-700">El horario quedará libre al instante y podrás avisar a la lista de espera.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button type="button" className={btn.peligro} onClick={() => cambiar('cancelada')}>Sí, cancelar cita</button>
                <button type="button" className={btn.secundario} onClick={() => setConfirmarCancelar(false)}>No, mantenerla</button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <p className="mb-2 text-sm font-semibold text-stone-700">Cambiar estado</p>
                <div className="grid grid-cols-3 gap-2">
                  {([['confirmada', CheckCircle2, 'Confirmó'], ['atendida', CalendarCheck, 'Atendida'], ['no_asistio', UserX, 'No asistió']] as const).map(([v, I, t]) => (
                    <button key={v} type="button" aria-pressed={estado === v} onClick={() => cambiar(v)} disabled={estado === v}
                      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border text-sm font-semibold ${estado === v ? `${ESTADOS[v].clase} border-transparent` : 'border-bio-100 bg-white hover:border-brand-600'}`}>
                      <I className="size-5" aria-hidden="true" /> {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                {futura && estado !== 'cancelada' && (
                  <button type="button" className={btn.whatsapp} onClick={recordar}>
                    <MessageCircle className="size-5" aria-hidden="true" /> Recordar cita por WhatsApp
                  </button>
                )}
                <Link to={`/app/pacientes/${p.id}`} onClick={onCerrar} className={btn.secundario}>
                  <FileText className="size-5" aria-hidden="true" /> Ver historia clínica
                </Link>
                {estado !== 'cancelada' && estado !== 'atendida' && (
                  <button type="button" className={`${btn.fantasma} text-coral-700 hover:bg-coral-50`} onClick={() => setConfirmarCancelar(true)}>
                    <Ban className="size-5" aria-hidden="true" /> Cancelar cita
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </Dialogo>
  )
}
