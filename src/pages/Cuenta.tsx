import { ArrowLeft, Check, Circle, Eye, X, EyeOff, LogIn, MailCheck, ShieldCheck, UserPlus } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Ilustracion } from '../components/Ilustraciones'
import { Logo } from '../components/Logo'
import { btn, Campo, input, tarjeta } from '../components/ui'
import { ErrorAmigable, iniciarSesion, pacienteVincular, reenviarVerificacion, registrarPaciente, tipoCuenta } from '../data/repository'
import { toast } from '../store/session'

const CLAVE_VOLVER = 'kiru-volver'
/** Solo se aceptan destinos internos del portal (evita redirecciones abiertas). */
const destinoSeguro = (v: string | null) => (v && v.startsWith('/portal') ? v : '/portal')

export function MarcoCuenta({ children, ancho = 'max-w-md' }: { children: ReactNode; ancho?: string }) {
  return (
    <div className="min-h-dvh bg-lienzo">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link to="/"><Logo alto={44} /></Link>
        <Link to="/" className={btn.fantasma}><ArrowLeft className="size-4" aria-hidden="true" /> Inicio</Link>
      </header>
      <main className={`mx-auto ${ancho} px-4 pt-2 pb-16 sm:px-6`}>{children}</main>
    </div>
  )
}

function ClaveCampo({ id, valor, onCambio, autoComplete, error, describe, onBlur }: { id: string; valor: string; onCambio: (v: string) => void; autoComplete: string; error?: string; describe?: string; onBlur?: () => void }) {
  const [ver, setVer] = useState(false)
  return (
    <div className="relative">
      <input id={id} type={ver ? 'text' : 'password'} autoComplete={autoComplete} className={`${input} pr-14`} value={valor}
        onChange={(e) => onCambio(e.target.value)} onBlur={onBlur} aria-invalid={!!error} aria-describedby={[describe, `${id}-err`].filter(Boolean).join(' ')} />
      <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-stone-600 hover:bg-bio-50">
        {ver ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
      </button>
    </div>
  )
}

/** Requisitos de la contraseña (Supabase Auth exige mínimo 8 caracteres). Se muestran antes de escribir. */
const REQUISITOS_CLAVE: [string, (c: string) => boolean][] = [
  ['Mínimo 8 caracteres', (c) => c.length >= 8],
  ['Al menos una letra', (c) => /[a-zA-Z]/.test(c)],
  ['Al menos un número', (c) => /\d/.test(c)],
]
const ERROR_CLAVE = 'La contraseña debe tener mínimo 8 caracteres, con al menos una letra y un número.'
const claveValida = (c: string) => REQUISITOS_CLAVE.every(([, ok]) => ok(c))

/** Lista de requisitos que se marca al escribir. Con `marcar` (al salir del campo) lo que falta se pinta en rojo con ✕: avisa sin mover el formulario. */
function RequisitosClave({ id, clave, marcar }: { id: string; clave: string; marcar?: boolean }) {
  return (
    <ul id={id} className="grid gap-1 text-sm sm:grid-cols-3" aria-label="Requisitos de la contraseña">
      {REQUISITOS_CLAVE.map(([t, ok]) => {
        const cumple = ok(clave)
        const falta = !cumple && marcar
        return (
          <li key={t} className={`flex items-center gap-1.5 ${cumple ? 'font-semibold text-bio-800' : falta ? 'font-semibold text-coral-700' : 'text-stone-600'}`}>
            {cumple ? <Check className="size-4 shrink-0" aria-hidden="true" /> : falta ? <X className="size-4 shrink-0" aria-hidden="true" /> : <Circle className="size-3.5 shrink-0" aria-hidden="true" />}
            {t}<span className="sr-only">{cumple ? ': cumplido' : ': falta'}</span>
          </li>
        )
      })}
    </ul>
  )
}

const MensajeError = ({ id, texto }: { id: string; texto?: string }) => <p id={id} className="text-sm font-medium text-coral-700">{texto}</p>

export function Ingresar() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const volver = params.get('volver')
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [sinVerificar, setSinVerificar] = useState(false)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => { if (volver) localStorage.setItem(CLAVE_VOLVER, destinoSeguro(volver)) }, [volver])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(''); setSinVerificar(false)
    if (!email.trim() || !clave) { setError('Escribe tu correo y tu contraseña.'); return }
    setEnviando(true)
    try {
      await iniciarSesion(email.trim(), clave)
      const { tipo } = await tipoCuenta()
      if (tipo === 'personal') { navigate('/app/hoy'); return }
      await pacienteVincular()
      const destino = destinoSeguro(volver ?? localStorage.getItem(CLAVE_VOLVER))
      localStorage.removeItem(CLAVE_VOLVER)
      navigate(destino)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No pudimos iniciar sesión.'
      if (msg.includes('Confirma tu correo') || msg.includes('verifica tu correo')) setSinVerificar(true)
      setError(msg)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <MarcoCuenta>
      <h1 className="text-4xl font-semibold tracking-tight">Iniciar sesión</h1>
      <p className="mt-2 text-stone-700">Entra para pedir una cita, ver tus citas y tu tratamiento.</p>
      {params.get('verificado') && (
        <p role="status" className="mt-4 flex items-start gap-2 rounded-2xl bg-bio-50 p-4 font-medium text-bio-900 ring-1 ring-bio-200">
          <MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> Tu correo quedó verificado. Ya puedes iniciar sesión.
        </p>
      )}
      <form onSubmit={enviar} noValidate className={`${tarjeta} mt-6 space-y-4 p-6`}>
        <Campo etiqueta="Correo" id="in-email">
          <input id="in-email" type="email" autoComplete="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="in-error" />
        </Campo>
        <Campo etiqueta="Contraseña" id="in-clave">
          <ClaveCampo id="in-clave" valor={clave} onCambio={setClave} autoComplete="current-password" />
        </Campo>
        <div role="alert" id="in-error">
          {error && <p className="text-sm font-medium text-coral-700">{error}</p>}
          {sinVerificar && (
            <button type="button" className={`${btn.fantasma} mt-1`} onClick={() => reenviarVerificacion(email.trim()).then(() => toast('Te reenviamos el correo de verificación.')).catch((e) => setError(e.message))}>
              Reenviar correo de verificación
            </button>
          )}
        </div>
        <button type="submit" disabled={enviando} className={`${btn.primario} w-full`}><LogIn className="size-5" aria-hidden="true" /> {enviando ? 'Entrando…' : 'Iniciar sesión'}</button>
      </form>
      <p className="mt-5 text-stone-700">¿Aún no tienes cuenta? <Link to={`/registro${volver ? `?volver=${encodeURIComponent(volver)}` : ''}`} className="inline-flex min-h-11 items-center font-semibold text-bio-700 underline underline-offset-2">Crear cuenta</Link></p>
      <p className="mt-8 text-sm text-stone-600"><Link to="/consultorio" className="inline-flex min-h-11 items-center underline underline-offset-2">Acceso del personal</Link></p>
    </MarcoCuenta>
  )
}

type Errores = Partial<Record<'nombres' | 'apellidos' | 'dni' | 'celular' | 'email' | 'clave' | 'consentimiento', string>>

export function Registro() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const volver = params.get('volver')
  const [f, setF] = useState({ nombres: '', apellidos: '', dni: '', celular: '', email: '', clave: '' })
  const [consentimiento, setConsentimiento] = useState(false)
  const [claveTocada, setClaveTocada] = useState(false)
  const [errores, setErrores] = useState<Errores>({})
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [verificar, setVerificar] = useState<string | null>(null)
  const [espera, setEspera] = useState(0)

  useEffect(() => { if (volver) localStorage.setItem(CLAVE_VOLVER, destinoSeguro(volver)) }, [volver])
  useEffect(() => { if (espera <= 0) return; const t = setTimeout(() => setEspera(espera - 1), 1000); return () => clearTimeout(t) }, [espera])

  function validar(): Errores {
    const e: Errores = {}
    if (f.nombres.trim().length < 2) e.nombres = 'Escribe tus nombres.'
    if (f.apellidos.trim().length < 2) e.apellidos = 'Escribe tus apellidos.'
    if (!/^\d{8}$/.test(f.dni)) e.dni = 'El DNI tiene 8 dígitos.'
    if (!/^9\d{8}$/.test(f.celular)) e.celular = 'El celular tiene 9 dígitos y empieza en 9.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Escribe un correo válido, por ejemplo nombre@gmail.com.'
    if (!claveValida(f.clave)) e.clave = f.clave ? ERROR_CLAVE : 'Escribe una contraseña de mínimo 8 caracteres.'
    if (!consentimiento) e.consentimiento = 'Necesitamos tu autorización para guardar tus datos.'
    return e
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    setError('')
    const e = validar()
    setErrores(e)
    if (Object.keys(e).length) { document.getElementById(`rg-${Object.keys(e)[0]}`)?.focus(); return }
    setEnviando(true)
    try {
      const { necesitaVerificar } = await registrarPaciente({ nombres: f.nombres.trim(), apellidos: f.apellidos.trim(), dni: f.dni, celular: f.celular, email: f.email.trim().toLowerCase(), password: f.clave })
      if (necesitaVerificar) { setVerificar(f.email.trim().toLowerCase()); setEspera(60); return }
      await pacienteVincular()
      navigate(destinoSeguro(volver))
    } catch (err) {
      const msg = err instanceof ErrorAmigable || err instanceof Error ? err.message : 'No pudimos crear tu cuenta.'
      // Si Auth rechaza la contraseña, el error se muestra junto al campo y el foco vuelve a él.
      if (/contraseña/i.test(msg)) { setErrores({ clave: msg }); document.getElementById('rg-clave')?.focus() } else setError(msg)
    } finally {
      setEnviando(false)
    }
  }

  if (verificar) return (
    <MarcoCuenta>
      <div className={`${tarjeta} mt-4 flex flex-col items-center p-8 text-center`}>
        <Ilustracion nombre="alDia" size={110} />
        <h1 className="mt-2 text-3xl font-semibold">Revisa tu correo</h1>
        <p className="mt-2 text-stone-700">Te enviamos un enlace a <b>{verificar}</b>. Ábrelo para verificar tu cuenta; después podrás pedir tu cita.</p>
        <p className="mt-2 text-sm text-stone-600">Si no lo ves en unos minutos, revisa la carpeta de spam o promociones.</p>
        <div className="mt-5 flex w-full flex-col gap-2">
          <button type="button" className={btn.secundario} disabled={espera > 0}
            onClick={() => reenviarVerificacion(verificar).then(() => { toast('Te reenviamos el correo.'); setEspera(60) }).catch((e) => toast(e.message, { tipo: 'error' }))}>
            {espera > 0 ? `Reenviar correo (en ${espera} s)` : 'Reenviar correo'}
          </button>
          <Link to={`/ingresar${volver ? `?volver=${encodeURIComponent(volver)}` : ''}`} className={btn.primario}>Ya lo verifiqué: iniciar sesión</Link>
        </div>
      </div>
    </MarcoCuenta>
  )

  const campo = (k: keyof typeof f, etiqueta: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, ayuda?: string) => (
    <Campo etiqueta={etiqueta} id={`rg-${k}`} ayuda={ayuda}>
      <input id={`rg-${k}`} className={input} value={f[k]} aria-invalid={!!errores[k]} aria-describedby={`rg-${k}-err`}
        onChange={(e) => setF({ ...f, [k]: props.inputMode === 'numeric' || props.inputMode === 'tel' ? e.target.value.replace(/\D/g, '') : e.target.value })} {...props} />
      <MensajeError id={`rg-${k}-err`} texto={errores[k]} />
    </Campo>
  )

  return (
    <MarcoCuenta ancho="max-w-2xl">
      <h1 className="text-4xl font-semibold tracking-tight">Crear cuenta</h1>
      <p className="mt-2 text-stone-700">Con tu cuenta pides citas en línea, recibes recordatorios y ves tu tratamiento.</p>
      <form onSubmit={enviar} noValidate className={`${tarjeta} mt-6 space-y-4 p-6`}>
        <div className="grid gap-4 sm:grid-cols-2">
          {campo('nombres', 'Nombres', { autoComplete: 'given-name' })}
          {campo('apellidos', 'Apellidos', { autoComplete: 'family-name' })}
          {campo('dni', 'DNI', { inputMode: 'numeric', maxLength: 8, autoComplete: 'off' })}
          {campo('celular', 'Celular', { inputMode: 'tel', maxLength: 9, autoComplete: 'tel-national', placeholder: '9XXXXXXXX' })}
        </div>
        {campo('email', 'Correo', { type: 'email', autoComplete: 'email' }, 'Te enviaremos un enlace para verificarlo y tus recordatorios.')}
        <Campo etiqueta="Contraseña" id="rg-clave">
          <RequisitosClave id="rg-clave-req" clave={f.clave} marcar={claveTocada} />
          <ClaveCampo id="rg-clave" valor={f.clave} autoComplete="new-password" error={errores.clave ?? (claveTocada && !claveValida(f.clave) ? ERROR_CLAVE : undefined)} describe="rg-clave-req"
            onCambio={(v) => { setF({ ...f, clave: v }); if (errores.clave && claveValida(v)) setErrores({ ...errores, clave: undefined }) }}
            onBlur={() => setClaveTocada(!!f.clave)} />
          <MensajeError id="rg-clave-err" texto={errores.clave} />
        </Campo>
        <div className={`rounded-2xl p-4 ring-1 ${errores.consentimiento ? 'bg-coral-50 ring-coral-200' : 'bg-lienzo ring-bio-100'}`}>
          <label className="flex cursor-pointer items-start gap-3">
            <input id="rg-consentimiento" type="checkbox" checked={consentimiento} onChange={(e) => setConsentimiento(e.target.checked)}
              className="mt-1 size-6 shrink-0 accent-bio-700" aria-describedby="rg-consentimiento-err" />
            <span className="text-sm text-tinta">
              <span className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="size-4 text-bio-700" aria-hidden="true" /> Autorizo el tratamiento de mis datos personales</span>
              Conforme a la Ley N.º 29733, Bio Salud-Oral usará mis datos y mi historia clínica solo para mi atención y para recordarme mis citas.
              Puedo pedir acceder, corregir o eliminar mis datos cuando quiera.
            </span>
          </label>
          <MensajeError id="rg-consentimiento-err" texto={errores.consentimiento} />
        </div>
        <p role="alert" className="text-sm font-medium text-coral-700">{error}</p>
        <button type="submit" disabled={enviando} className={`${btn.primario} w-full`}><UserPlus className="size-5" aria-hidden="true" /> {enviando ? 'Creando tu cuenta…' : 'Crear cuenta'}</button>
      </form>
      <p className="mt-5 text-stone-700">¿Ya tienes cuenta? <Link to={`/ingresar${volver ? `?volver=${encodeURIComponent(volver)}` : ''}`} className="inline-flex min-h-11 items-center font-semibold text-bio-700 underline underline-offset-2">Iniciar sesión</Link></p>
    </MarcoCuenta>
  )
}
