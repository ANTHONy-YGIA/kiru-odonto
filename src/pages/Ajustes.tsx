import { Copy, LogOut, RotateCcw, UserMinus, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { avisarCambios } from '../components/NuevaCita'
import { btn, Campo, EncabezadoPagina, input, tarjeta } from '../components/ui'
import { actualizarConsultorio, cerrarSesion, invitarAsistente, listarEquipo, quitarAsistente, restablecerDemo } from '../data/repository'
import { useDatos } from '../lib/useDatos'
import { toast, toastError, useSesion } from '../store/session'

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export function Ajustes() {
  const navigate = useNavigate()
  const { consultorio, perfil, cargar, limpiar } = useSesion()
  const [f, setF] = useState(() => ({
    nombre: consultorio?.nombre ?? '', mapa: consultorio?.mapa_query ?? '', direccion: consultorio?.direccion ?? '', ciudad: consultorio?.ciudad ?? '', whatsapp: consultorio?.whatsapp ?? '',
    dias: consultorio?.horario.dias ?? [], manana: consultorio?.horario.bloques[0] ?? ['09:00', '13:00'], tarde: consultorio?.horario.bloques[1] ?? ['15:00', '19:00'],
  }))
  const [confirmar, setConfirmar] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  if (!consultorio) return null

  async function guardar(e: FormEvent) {
    e.preventDefault()
    try {
      await actualizarConsultorio(consultorio!.id, {
        nombre: f.nombre, direccion: f.direccion, ciudad: f.ciudad, whatsapp: f.whatsapp.replace(/\D/g, ''), mapa_query: f.mapa.trim(),
        horario: { dias: [...f.dias].sort(), bloques: [f.manana as [string, string], f.tarde as [string, string]], slot: 30 },
      })
      await cargar()
      toast('Datos del consultorio guardados')
    } catch (err) { toastError(err) }
  }

  async function restablecer() {
    setTrabajando(true)
    try { await restablecerDemo(); await cargar(); avisarCambios(); setConfirmar(false); toast('Demo restablecida con los datos de ejemplo') } catch (err) { toastError(err) } finally { setTrabajando(false) }
  }

  async function salir() {
    await cerrarSesion(); limpiar(); navigate(consultorio?.es_demo ? '/' : '/consultorio')
  }

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Ajustes" subtitulo={`${perfil?.nombre} · ${perfil?.rol === 'doctor' ? 'Doctor(a)' : 'Asistente'}`} />

      <form onSubmit={guardar} className={`${tarjeta} space-y-4 p-5`}>
        <h2 className="text-lg font-bold">Datos del consultorio</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre" id="a-nombre"><input id="a-nombre" className={input} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Ciudad" id="a-ciudad"><input id="a-ciudad" className={input} value={f.ciudad} onChange={(e) => setF({ ...f, ciudad: e.target.value })} /></Campo>
          <Campo etiqueta="Dirección" id="a-dir" ayuda="Aparece en los recordatorios."><input id="a-dir" className={input} value={f.direccion} onChange={(e) => setF({ ...f, direccion: e.target.value })} /></Campo>
          <Campo etiqueta="WhatsApp del consultorio" id="a-wa" ayuda={consultorio.es_demo ? 'En la demo los enlaces se abren sin número.' : undefined}>
            <input id="a-wa" inputMode="tel" className={input} value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          </Campo>
          <Campo etiqueta="Ubicación en el mapa (opcional)" id="a-mapa" ayuda="Si el mapa de la página pública no marca bien el local, escribe aquí cómo buscarlo en Google Maps (por ejemplo, el nombre del local y la ciudad).">
            <input id="a-mapa" className={input} value={f.mapa} onChange={(e) => setF({ ...f, mapa: e.target.value })} />
          </Campo>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-stone-800">Días de atención</legend>
          <div className="flex flex-wrap gap-2">
            {DIAS.map((d, i) => {
              const n = i + 1, on = f.dias.includes(n)
              return <button key={d} type="button" aria-pressed={on} onClick={() => setF({ ...f, dias: on ? f.dias.filter((x) => x !== n) : [...f.dias, n] })}
                className={`min-h-11 min-w-14 rounded-xl border font-semibold ${on ? 'border-brand-700 bg-brand-700 text-white' : 'border-bio-100 bg-white'}`}>{d}</button>
            })}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          {([['manana', 'Turno mañana'], ['tarde', 'Turno tarde']] as const).map(([k, t]) => (
            <fieldset key={k}>
              <legend className="mb-1 text-sm font-semibold text-stone-800">{t}</legend>
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor={`${k}-ini`}>{t}: inicio</label>
                <input id={`${k}-ini`} type="time" step={1800} className={`${input} min-w-0 px-3`} value={f[k][0]} onChange={(e) => setF({ ...f, [k]: [e.target.value, f[k][1]] })} />
                <span aria-hidden="true">a</span>
                <label className="sr-only" htmlFor={`${k}-fin`}>{t}: fin</label>
                <input id={`${k}-fin`} type="time" step={1800} className={`${input} min-w-0 px-3`} value={f[k][1]} onChange={(e) => setF({ ...f, [k]: [f[k][0], e.target.value] })} />
              </div>
            </fieldset>
          ))}
        </div>
        <button type="submit" className={btn.primario}>Guardar cambios</button>
      </form>

      <Equipo />

      {consultorio.es_demo && (
        <section className={`${tarjeta} p-5`}>
          <h2 className="text-lg font-bold">Restablecer demo</h2>
          <p className="text-stone-700">Borra todo lo que cambiaste y vuelve a cargar los pacientes y citas de ejemplo, con fechas desde hoy.</p>
          {!confirmar ? (
            <button type="button" className={`${btn.secundario} mt-3`} onClick={() => setConfirmar(true)}><RotateCcw className="size-5" aria-hidden="true" /> Restablecer demo</button>
          ) : (
            <div role="alertdialog" aria-labelledby="rd-t" className="mt-3 rounded-xl border border-coral-200 bg-coral-50 p-4">
              <p id="rd-t" className="font-semibold text-coral-800">¿Restablecer? Se perderán los cambios que hiciste en la demo.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button type="button" className={btn.peligro} disabled={trabajando} onClick={restablecer}>{trabajando ? 'Restableciendo…' : 'Sí, restablecer'}</button>
                <button type="button" className={btn.secundario} onClick={() => setConfirmar(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </section>
      )}

      <button type="button" className={btn.fantasma} onClick={salir}><LogOut className="size-5" aria-hidden="true" /> Cerrar sesión</button>
    </div>
  )
}

function Equipo() {
  const { perfil, consultorio } = useSesion()
  const { datos: equipo, recargar } = useDatos(() => listarEquipo(), [])
  const [f, setF] = useState({ nombre: '', email: '' })
  const [creada, setCreada] = useState<{ email: string; temporal: string } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [quitar, setQuitar] = useState<string | null>(null)
  const esDoctor = perfil?.rol === 'doctor'
  const demo = consultorio?.es_demo

  async function invitar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    try {
      const r = await invitarAsistente(f.email.trim(), f.nombre.trim())
      setCreada(r)
      setF({ nombre: '', email: '' })
      recargar()
    } catch (err) { toastError(err) } finally { setEnviando(false) }
  }

  return (
    <section className={`${tarjeta} space-y-4 p-5`} aria-labelledby="equipo-t">
      <div>
        <h2 id="equipo-t" className="text-xl font-semibold">Equipo</h2>
        <p className="text-stone-600">Quién puede entrar al sistema del consultorio. No hay registro público: el doctor agrega a su asistente.</p>
      </div>
      <ul className="divide-y divide-bio-50">
        {equipo?.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
            <span className="grid size-10 place-items-center rounded-full bg-bio-100 font-semibold text-bio-900" aria-hidden="true">{m.nombre.replace(/^Dra?\.\s*/, '').charAt(0)}</span>
            <span className="min-w-0 flex-1"><b className="block">{m.nombre}{m.id === perfil?.id ? ' (tú)' : ''}</b><span className="text-sm text-stone-600">{m.rol === 'doctor' ? 'Doctor' : 'Asistente'}{m.email ? ` · ${m.email}` : ''}{m.debe_cambiar_clave ? ' · aún no cambia su contraseña temporal' : ''}</span></span>
            {esDoctor && m.rol === 'asistente' && (quitar === m.id ? (
              <span className="flex gap-2">
                <button type="button" className={`${btn.peligro} min-h-11`} onClick={() => quitarAsistente(m.id).then(() => { toast(`${m.nombre} ya no tiene acceso`); setQuitar(null); recargar() }).catch(toastError)}>Sí, quitar acceso</button>
                <button type="button" className={`${btn.secundario} min-h-11`} onClick={() => setQuitar(null)}>Cancelar</button>
              </span>
            ) : (
              <button type="button" className={`${btn.fantasma} text-coral-700 hover:bg-coral-50`} onClick={() => setQuitar(m.id)}><UserMinus className="size-4" aria-hidden="true" /> Quitar acceso</button>
            ))}
          </li>
        ))}
      </ul>

      {creada && (
        <div role="status" className="rounded-2xl bg-sol-100 p-4 ring-1 ring-sol-300">
          <p className="font-semibold">Cuenta creada para {creada.email}</p>
          <p className="text-sm text-stone-700">Entrégale esta contraseña temporal en persona o por WhatsApp. Al entrar en “Acceso del personal” se le pedirá crear una propia. No se volverá a mostrar.</p>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <code className="rounded-xl bg-white px-3 py-2 font-mono text-lg font-bold tracking-wider">{creada.temporal}</code>
            <button type="button" className={`${btn.secundario} min-h-11`} onClick={() => navigator.clipboard.writeText(creada.temporal).then(() => toast('Contraseña copiada'))}><Copy className="size-4" aria-hidden="true" /> Copiar</button>
          </p>
        </div>
      )}

      {esDoctor && !demo && (
        <form onSubmit={invitar} className="grid gap-3 rounded-2xl bg-lienzo p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Campo etiqueta="Nombre de la asistente" id="eq-n"><input id="eq-n" required className={input} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Correo" id="eq-e"><input id="eq-e" type="email" required className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Campo>
          <button type="submit" disabled={enviando} className={btn.menta}><UserPlus className="size-5" aria-hidden="true" /> {enviando ? 'Creando…' : 'Invitar'}</button>
        </form>
      )}
      {esDoctor && demo && <p className="rounded-2xl bg-lienzo p-4 text-sm text-stone-700">En el modo demostración no se crean cuentas reales. En el consultorio, aquí el doctor escribe el nombre y el correo de su asistente y recibe una contraseña temporal para entregarle.</p>}
      {!esDoctor && <p className="text-sm text-stone-600">Solo el doctor puede agregar o quitar personas del equipo.</p>}
    </section>
  )
}
