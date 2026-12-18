import { Building2, Loader2, Sparkles, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { btn, Campo, input, tarjeta } from '../components/ui'
import { crearCuenta, iniciarSesion, portalAcceso, registrarConsultorio } from '../data/repository'
import { toast, toastError, useSesion } from '../store/session'
import { useProbarDemo } from './Landing'

export function Acceso() {
  const [params, setParams] = useSearchParams()
  const rol = params.get('rol') === 'paciente' ? 'paciente' : 'consultorio'
  const pasoConsultorio = params.get('paso') === 'consultorio'

  return (
    <div className="min-h-dvh bg-stone-50">
      <div className="awayu" aria-hidden="true" />
      <main className="mx-auto max-w-md px-5 py-8">
        <Link to="/" aria-label="KiruOdonto, ir al inicio"><Logo /></Link>
        <h1 className="mt-8 text-3xl font-extrabold tracking-tight">{pasoConsultorio ? 'Datos de tu consultorio' : 'Entrar'}</h1>

        {pasoConsultorio ? <RegistroConsultorio /> : (
          <>
            <div role="tablist" aria-label="Tipo de acceso" className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-stone-200/70 p-1">
              {([['consultorio', 'Consultorio', Building2], ['paciente', 'Paciente', UserRound]] as const).map(([v, t, I]) => (
                <button key={v} role="tab" type="button" aria-selected={rol === v} aria-controls={`panel-${v}`} id={`tab-${v}`}
                  onClick={() => setParams(v === 'paciente' ? { rol: 'paciente' } : {})}
                  className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-150 ${rol === v ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-700'}`}>
                  <I className="size-5" aria-hidden="true" /> {t}
                </button>
              ))}
            </div>
            <div role="tabpanel" id={`panel-${rol}`} aria-labelledby={`tab-${rol}`} className="mt-5">
              {rol === 'consultorio' ? <AccesoConsultorio /> : <AccesoPaciente />}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

function AccesoConsultorio() {
  const navigate = useNavigate()
  const cargar = useSesion((s) => s.cargar)
  const { probar, cargando: cargandoDemo } = useProbarDemo()
  const [modo, setModo] = useState<'entrar' | 'crear'>('entrar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    try {
      if (modo === 'entrar') {
        await iniciarSesion(email, password)
        await cargar()
        const { estado } = useSesion.getState()
        navigate(estado === 'sin_consultorio' ? '/acceso?paso=consultorio' : '/app/hoy')
      } else {
        const { necesitaConfirmar } = await crearCuenta(email, password)
        if (necesitaConfirmar) toast('Te enviamos un correo. Confirma tu cuenta y luego entra aquí.')
        else { await cargar(); navigate('/acceso?paso=consultorio') }
      }
    } catch (err) {
      toastError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className={`${tarjeta} border-brand-200 bg-brand-50/60 p-5`}>
        <p className="flex items-center gap-2 font-display text-lg font-bold"><Sparkles className="size-5 text-brand-700" aria-hidden="true" /> ¿Solo quieres probar?</p>
        <p className="mt-1 text-stone-700">Entra sin registrarte a un consultorio de ejemplo con datos ficticios. Nadie más ve tus cambios.</p>
        <button type="button" onClick={probar} disabled={cargandoDemo} className={`${btn.primario} mt-4 w-full`}>
          {cargandoDemo ? <><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Preparando tu demo…</> : 'Probar demo'}
        </button>
      </div>

      <form onSubmit={enviar} className={`${tarjeta} space-y-4 p-5`}>
        <p className="font-display text-lg font-bold">{modo === 'entrar' ? 'Cuenta del consultorio' : 'Crear cuenta del consultorio'}</p>
        <Campo etiqueta="Correo" id="email">
          <input id="email" type="email" required autoComplete="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Campo>
        <Campo etiqueta="Contraseña" id="password" ayuda={modo === 'crear' ? 'Mínimo 8 caracteres.' : undefined}>
          <input id="password" type="password" required minLength={modo === 'crear' ? 8 : undefined}
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Campo>
        <button type="submit" disabled={enviando} className={`${btn.secundario} w-full`}>
          {enviando ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}
        </button>
        <button type="button" className={`${btn.fantasma} w-full`} onClick={() => setModo(modo === 'entrar' ? 'crear' : 'entrar')}>
          {modo === 'entrar' ? '¿Consultorio nuevo? Crear cuenta' : 'Ya tengo cuenta'}
        </button>
      </form>
    </div>
  )
}

function AccesoPaciente() {
  const navigate = useNavigate()
  const [dni, setDni] = useState('')
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^\d{8}$/.test(dni) || !/^\d{4}$/.test(codigo)) { setError('Escribe tu DNI (8 dígitos) y el código de 4 dígitos que te dio el consultorio.'); return }
    setEnviando(true)
    try {
      const token = await portalAcceso(dni, codigo)
      if (token) navigate(`/p/${token}`)
      else setError('No encontramos una cita con ese DNI y código. Revisa los números o escribe al consultorio.')
    } catch (err) {
      toastError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className={`${tarjeta} space-y-4 p-5`} noValidate>
      <p className="text-stone-700">Mira tu próxima cita, confírmala o pide cambiarla. No necesitas contraseña.</p>
      <Campo etiqueta="DNI" id="p-dni">
        <input id="p-dni" inputMode="numeric" maxLength={8} className={input} value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))} aria-describedby="p-error" />
      </Campo>
      <Campo etiqueta="Código de 4 dígitos" id="p-codigo" ayuda="Está en el mensaje de WhatsApp del consultorio.">
        <input id="p-codigo" inputMode="numeric" maxLength={4} className={input} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} aria-describedby="p-error" />
      </Campo>
      <p id="p-error" role="alert" className="text-sm font-medium text-coral-700">{error}</p>
      <button type="submit" disabled={enviando} className={`${btn.primario} w-full`}>{enviando ? 'Buscando…' : 'Ver mi cita'}</button>
    </form>
  )
}

function RegistroConsultorio() {
  const navigate = useNavigate()
  const cargar = useSesion((s) => s.cargar)
  const [f, setF] = useState({ consultorio: '', ciudad: 'Juliaca, Puno', direccion: '', whatsapp: '', nombre: '', rol: 'doctor' as 'doctor' | 'asistente' })
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    try {
      await registrarConsultorio(f)
      await cargar()
      navigate('/app/hoy')
    } catch (err) {
      toastError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} className={`${tarjeta} mt-5 space-y-4 p-5`}>
      <p className="text-stone-700">Un último paso: cuéntanos sobre tu consultorio.</p>
      <Campo etiqueta="Nombre del consultorio" id="r-consultorio"><input id="r-consultorio" required className={input} value={f.consultorio} onChange={(e) => setF({ ...f, consultorio: e.target.value })} /></Campo>
      <Campo etiqueta="Ciudad" id="r-ciudad"><input id="r-ciudad" required className={input} value={f.ciudad} onChange={(e) => setF({ ...f, ciudad: e.target.value })} /></Campo>
      <Campo etiqueta="Dirección" id="r-direccion" ayuda="Aparece en los recordatorios a tus pacientes."><input id="r-direccion" required className={input} value={f.direccion} onChange={(e) => setF({ ...f, direccion: e.target.value })} /></Campo>
      <Campo etiqueta="WhatsApp del consultorio" id="r-wa"><input id="r-wa" required inputMode="tel" placeholder="9XXXXXXXX" className={input} value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} /></Campo>
      <Campo etiqueta="Tu nombre" id="r-nombre"><input id="r-nombre" required className={input} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Campo>
      <Campo etiqueta="Tu rol" id="r-rol">
        <select id="r-rol" className={input} value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value as 'doctor' | 'asistente' })}>
          <option value="doctor">Doctor(a)</option>
          <option value="asistente">Asistente</option>
        </select>
      </Campo>
      <button type="submit" disabled={enviando} className={`${btn.primario} w-full`}>{enviando ? 'Guardando…' : 'Crear consultorio'}</button>
    </form>
  )
}
