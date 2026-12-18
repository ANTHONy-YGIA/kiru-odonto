import { addDays, startOfDay } from 'date-fns'
import { MessageCircle, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { abrirNuevaCita } from '../components/AppLayout'
import { Ilustracion } from '../components/Ilustraciones'
import { btn, Campo, Cargando, Dialogo, EncabezadoPagina, input, tarjeta, Vacio } from '../components/ui'
import { agregarAEspera, listarCitas, listarEspera, listarPacientes, marcarAvisado, quitarDeEspera } from '../data/repository'
import { diaRelativo, hora, slotsDelDia } from '../lib/fechas'
import { useDatos } from '../lib/useDatos'
import { enlaceWhatsApp, mensajeEspacioLibre } from '../lib/whatsapp'
import { toast, toastError, useSesion } from '../store/session'
import { MOTIVOS } from '../types'

export function Espera() {
  const consultorio = useSesion((s) => s.consultorio)
  const hoy = startOfDay(new Date())
  const { datos, error, recargar } = useDatos(async () => {
    const [espera, citas] = await Promise.all([listarEspera(), listarCitas(hoy, addDays(hoy, 2))])
    return { espera, citas }
  }, [], { realtime: true })
  const [agregar, setAgregar] = useState(false)
  if (!consultorio) return null

  // Primer bloque libre hoy o mañana: es la sugerencia para la lista de espera.
  const libre = datos ? [hoy, addDays(hoy, 1)].flatMap((d) => slotsDelDia(d, consultorio.horario, datos.citas)).find((s) => s.estado === 'libre') : undefined
  const primero = datos?.espera.find((e) => !e.avisado_at) ?? datos?.espera[0]

  return (
    <div>
      <EncabezadoPagina titulo="Lista de espera" subtitulo="Pacientes que quieren una cita antes"
        accion={<button type="button" className={btn.secundario} onClick={() => setAgregar(true)}><Plus className="size-5" aria-hidden="true" /> Agregar</button>} />
      {error && <p role="alert" className="text-coral-700">{error}</p>}
      {!datos ? <Cargando /> : (
        <>
          {libre && primero?.paciente && (
            <div className="mb-5 rounded-2xl border border-brand-200 bg-brand-50 p-4">
              <p className="font-display text-lg font-bold text-brand-900">
                Hay un espacio {diaRelativo(libre.inicio)} a las {hora(libre.inicio)}: avisa a {primero.paciente.nombres.split(' ')[0]} {primero.paciente.apellidos.split(' ')[0]}
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <a className={btn.whatsapp} target="_blank" rel="noopener"
                  href={enlaceWhatsApp(primero.paciente.celular, mensajeEspacioLibre(primero.paciente, libre.inicio, consultorio), consultorio.es_demo)}
                  onClick={() => { marcarAvisado(primero.id).then(recargar).catch(toastError) }}>
                  <MessageCircle className="size-5" aria-hidden="true" /> Avisar por WhatsApp
                </a>
                <button type="button" className={btn.secundario} onClick={() => abrirNuevaCita({ pacienteId: primero.paciente_id, inicio: libre.inicio })}>Agendar en ese espacio</button>
              </div>
            </div>
          )}
          {datos.espera.length === 0 ? (
            <Vacio icono={<Ilustracion nombre="espera" />} titulo="La lista está vacía" texto="Cuando un paciente pida adelantar su cita, agrégalo aquí y te avisaremos si se libera un espacio." />
          ) : (
            <ol className="space-y-3">
              {datos.espera.map((e) => e.paciente && (
                <li key={e.id} className={`${tarjeta} flex flex-wrap items-center gap-3 p-4`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-tinta">{e.paciente.nombres} {e.paciente.apellidos}</p>
                    <p className="text-sm text-stone-600">{e.motivo}{e.preferencia ? ` · Prefiere: ${e.preferencia}` : ''}</p>
                    {e.avisado_at && <p className="text-sm font-medium text-emerald-800">Avisado {diaRelativo(e.avisado_at)} a las {hora(e.avisado_at)}</p>}
                  </div>
                  <button type="button" className={btn.secundario} onClick={() => abrirNuevaCita({ pacienteId: e.paciente_id })}>Agendar</button>
                  <button type="button" aria-label={`Quitar a ${e.paciente.nombres} de la lista`} className="grid size-12 place-items-center rounded-xl text-stone-600 hover:bg-coral-50 hover:text-coral-700"
                    onClick={() => quitarDeEspera(e.id).then(() => { recargar(); toast(`${e.paciente!.nombres.split(' ')[0]} salió de la lista de espera`) }).catch(toastError)}>
                    <Trash2 className="size-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      <AgregarEspera abierto={agregar} onCerrar={() => setAgregar(false)} onListo={() => { setAgregar(false); recargar() }} />
    </div>
  )
}

function AgregarEspera({ abierto, onCerrar, onListo }: { abierto: boolean; onCerrar: () => void; onListo: () => void }) {
  const consultorio = useSesion((s) => s.consultorio)
  const { datos: pacientes } = useDatos(() => listarPacientes(), [])
  const [f, setF] = useState({ paciente_id: '', motivo: 'Evaluación', preferencia: '' })
  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!consultorio || !f.paciente_id) return
    try { await agregarAEspera(consultorio.id, f); toast('Agregado a la lista de espera'); onListo() } catch (err) { toastError(err) }
  }
  return (
    <Dialogo abierto={abierto} onCerrar={onCerrar} titulo="Agregar a la lista de espera">
      <form onSubmit={enviar} className="space-y-4">
        <Campo etiqueta="Paciente" id="le-p">
          <select id="le-p" required className={input} value={f.paciente_id} onChange={(e) => setF({ ...f, paciente_id: e.target.value })}>
            <option value="">Elige un paciente</option>
            {pacientes?.map((p) => <option key={p.id} value={p.id}>{p.apellidos}, {p.nombres} · {p.dni}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Motivo" id="le-m">
          <select id="le-m" className={input} value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })}>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</select>
        </Campo>
        <Campo etiqueta="Preferencia de horario" id="le-pr"><input id="le-pr" className={input} placeholder="Ej.: tardes" value={f.preferencia} onChange={(e) => setF({ ...f, preferencia: e.target.value })} /></Campo>
        <button type="submit" className={`${btn.primario} w-full`} disabled={!f.paciente_id}>Agregar</button>
      </form>
    </Dialogo>
  )
}
