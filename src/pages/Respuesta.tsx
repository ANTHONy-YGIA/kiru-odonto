import { CalendarX2, CheckCircle2, Clock, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Ilustracion } from '../components/Ilustraciones'
import { btn, Cargando, tarjeta, Vacio } from '../components/ui'
import { respuestaCita, responderCita } from '../data/repository'
import { capitalizar, fechaLarga, hora, saludo } from '../lib/fechas'
import type { RespuestaCita } from '../types'
import { MarcoCuenta } from './Cuenta'

/**
 * Respuesta al recordatorio (correo o notificación), sin iniciar sesión.
 * El enlace NO responde solo: pide un toque de confirmación. Así los antivirus de correo
 * que abren enlaces automáticamente no pueden confirmar ni cancelar por el paciente.
 */
export function Respuesta() {
  const { token = '' } = useParams()
  const [params] = useSearchParams()
  const sugerida = params.get('r') === 'no' ? 'no_ire' : 'asistire'
  const [d, setD] = useState<RespuestaCita | null | undefined>(undefined)
  const [hecho, setHecho] = useState<'asistire' | 'no_ire' | null>(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => { respuestaCita(token).then(setD).catch(() => setD(null)) }, [token])

  async function responder(a: 'asistire' | 'no_ire') {
    setEnviando(true); setError('')
    try { await responderCita(token, a); setHecho(a) } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar tu respuesta.') } finally { setEnviando(false) }
  }

  if (d === undefined) return <MarcoCuenta><Cargando texto="Buscando tu cita…" /></MarcoCuenta>
  if (d === null) return <MarcoCuenta><Vacio icono={<Ilustracion nombre="error" />} titulo="Este enlace no es válido" texto="Puede estar incompleto. Revisa el último recordatorio o entra a tu portal."><Link to="/ingresar" className={`${btn.primario} mt-2`}>Iniciar sesión</Link></Vacio></MarcoCuenta>

  if (hecho) return (
    <MarcoCuenta>
      <section role="status" className={`${tarjeta} flex flex-col items-center p-8 text-center`}>
        <Ilustracion nombre={hecho === 'asistire' ? 'alDia' : 'agenda'} size={110} />
        <h1 className="mt-2 text-3xl font-semibold">{hecho === 'asistire' ? '¡Gracias! Te esperamos' : 'Listo, avisamos al consultorio'}</h1>
        <p className="mt-2 text-stone-700">{hecho === 'asistire' ? `Confirmaste tu cita del ${fechaLarga(d.inicio)} a las ${hora(d.inicio)}.` : 'Tu cita quedó cancelada y el horario se liberó para otra persona.'}</p>
        {hecho === 'no_ire' && <Link to="/portal/pedir" className={`${btn.primario} mt-5`}>Pedir otra cita</Link>}
      </section>
    </MarcoCuenta>
  )

  const cerrada = d.usado || d.vencido || (d.estado !== 'por_confirmar' && d.estado !== 'confirmada')
  return (
    <MarcoCuenta>
      <h1 className="text-3xl font-semibold tracking-tight">{saludo()}, {d.nombre}</h1>
      <section aria-labelledby="cita-t" className="mt-4 overflow-hidden rounded-[28px] bg-white shadow-[var(--shadow-soft)]">
        <div className="bg-bio-800 p-6 text-white">
          <h2 id="cita-t" className="font-sans text-base font-semibold text-bio-100">Tu cita en {d.consultorio}</h2>
          <p className="mt-1 font-display text-3xl leading-tight font-semibold text-white">{capitalizar(fechaLarga(d.inicio))}</p>
          <p className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold"><Clock className="size-6" aria-hidden="true" /> {hora(d.inicio)}</p>
        </div>
        <div className="space-y-2 p-6">
          <p className="font-semibold">{d.motivo}</p>
          <p className="flex items-start gap-2 text-stone-700"><MapPin className="mt-0.5 size-5 shrink-0 text-bio-700" aria-hidden="true" /> {[d.direccion, d.ciudad].filter(Boolean).join(', ')}</p>
        </div>
      </section>

      {cerrada ? (
        <p role="status" className="mt-5 rounded-2xl bg-lienzo p-4 text-stone-700 ring-1 ring-bio-100">
          {d.usado ? `Ya respondiste a este recordatorio${d.accion === 'asistire' ? ': asistirás' : d.accion === 'no_ire' ? ': no podrás ir' : ''}.` : d.vencido ? 'Esta cita ya pasó.' : 'Esta cita ya no admite cambios.'} Si necesitas algo, comunícate con el consultorio.
        </p>
      ) : (
        <div className="mt-5">
          <p className="mb-3 text-lg font-semibold">¿Asistirás?</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" disabled={enviando} onClick={() => responder('asistire')}
              className={`${btn.primario} min-h-14 text-lg ${sugerida === 'asistire' ? 'ring-4 ring-bio-200' : ''}`}>
              <CheckCircle2 className="size-6" aria-hidden="true" /> Sí, asistiré
            </button>
            <button type="button" disabled={enviando} onClick={() => responder('no_ire')}
              className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full border-2 border-coral-200 bg-white px-6 text-lg font-semibold text-coral-700 hover:bg-coral-50 ${sugerida === 'no_ire' ? 'ring-4 ring-coral-100' : ''}`}>
              <CalendarX2 className="size-6" aria-hidden="true" /> No podré ir
            </button>
          </div>
          <p className="mt-3 text-sm text-stone-600">Tu respuesta llega al instante a la agenda del consultorio. Solo puedes responder una vez.</p>
          <p role="alert" className="mt-2 text-sm font-medium text-coral-700">{error}</p>
        </div>
      )}
    </MarcoCuenta>
  )
}
