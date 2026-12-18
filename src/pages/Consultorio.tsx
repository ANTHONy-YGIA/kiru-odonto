import { motion } from 'framer-motion'
import { Eye, EyeOff, KeyRound, LogIn } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { FirmaKiru, Logo } from '../components/Logo'
import { btn, Campo, input, tarjeta } from '../components/ui'
import { cambiarClave, cerrarSesion, iniciarSesion } from '../data/repository'
import { toast, toastError, useSesion } from '../store/session'

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-lienzo lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-bio-900 p-12 text-bio-50 lg:flex lg:flex-col lg:justify-between">
        <Logo alto={56} claro />
        <div>
          <p className="max-w-[18ch] font-display text-5xl leading-[1.05] font-semibold text-white">La agenda y las historias del consultorio, en un solo lugar.</p>
          <p className="mt-4 max-w-[44ch] text-bio-100">Acceso exclusivo para el personal de Bio Salud-Oral.</p>
        </div>
        <FirmaKiru claro />
        <svg className="pointer-events-none absolute -right-24 -bottom-24 size-[420px] opacity-[0.08]" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M50 25C42 18.5 33.5 15 24.5 17 13 19.6 8.6 31 11.6 43c3 11.8 8 19.6 12 30.6 3 8.4 5.2 14.4 9.4 14.4 4.6 0 5.8-7.6 8.6-14.2C43.6 68.9 46 66.5 50 66.5s6.4 2.4 8.4 7.3c2.8 6.6 4 14.2 8.6 14.2 4.2 0 6.4-6 9.4-14.4 4-11 9-18.8 12-30.6C91.4 31 87 19.6 75.5 17 66.5 15 58 18.5 50 25Z" fill="none" stroke="#fff" strokeWidth="5" />
        </svg>
      </aside>
      <main className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden"><Logo alto={48} /></div>
          {children}
          <p className="mt-8 text-sm lg:hidden"><FirmaKiru /></p>
        </div>
      </main>
    </div>
  )
}

export function Consultorio() {
  const navigate = useNavigate()
  const { estado, consultorio, cargar } = useSesion()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ver, setVer] = useState(false)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => { void cargar() }, [cargar])
  if (estado === 'listo' && consultorio && !consultorio.es_demo) return <Navigate to="/app/hoy" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    try {
      await iniciarSesion(email.trim(), password)
      await cargar()
      const s = useSesion.getState()
      navigate(s.perfil?.debe_cambiar_clave ? '/consultorio/clave' : '/app/hoy')
    } catch (err) {
      toastError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Marco>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="mt-8 text-4xl font-semibold tracking-tight">Acceso del personal</h1>
        <p className="mt-2 text-stone-700">Entra con el correo y la contraseña que te dio el consultorio.</p>
        <form onSubmit={enviar} className={`${tarjeta} mt-6 space-y-4 p-6`}>
          <Campo etiqueta="Correo" id="email">
            <input id="email" type="email" required autoComplete="username" className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Campo>
          <Campo etiqueta="Contraseña" id="password">
            <div className="relative">
              <input id="password" type={ver ? 'text' : 'password'} required autoComplete="current-password" className={`${input} pr-14`} value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute top-1/2 right-1.5 grid size-10 -translate-y-1/2 place-items-center rounded-full text-stone-600 hover:bg-bio-50">
                {ver ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
              </button>
            </div>
          </Campo>
          <button type="submit" disabled={enviando} className={`${btn.primario} w-full`}><LogIn className="size-5" aria-hidden="true" /> {enviando ? 'Entrando…' : 'Entrar'}</button>
          <p className="text-sm text-stone-600">¿Olvidaste tu contraseña? Pídele al doctor que te genere una nueva desde Ajustes.</p>
        </form>
        <p className="mt-5 text-sm text-stone-700">¿Eres paciente? <Link to="/paciente" className="font-semibold text-bio-700 underline underline-offset-2">Ver mi cita</Link></p>
      </motion.div>
    </Marco>
  )
}

/** Primera entrada de una asistente: cambia la contraseña temporal. */
export function CambiarClave() {
  const navigate = useNavigate()
  const { estado, perfil, cargar, limpiar } = useSesion()
  const [clave, setClave] = useState('')
  const [repetir, setRepetir] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => { void cargar() }, [cargar])
  if (estado === 'sin_sesion') return <Navigate to="/consultorio" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (clave.length < 8 || !/\d/.test(clave) || !/[a-zA-Z]/.test(clave)) { setError('Usa al menos 8 caracteres, con letras y números.'); return }
    if (clave !== repetir) { setError('Las dos contraseñas no coinciden.'); return }
    setEnviando(true)
    try {
      await cambiarClave(clave)
      await cargar()
      toast('Contraseña actualizada. ¡Bienvenida!')
      navigate('/app/hoy')
    } catch (err) {
      toastError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Marco>
      <h1 className="mt-8 text-4xl font-semibold tracking-tight">Crea tu contraseña</h1>
      <p className="mt-2 text-stone-700">Hola{perfil ? `, ${perfil.nombre.split(' ')[0]}` : ''}. Entraste con una contraseña temporal; elige una propia para seguir.</p>
      <form onSubmit={enviar} noValidate className={`${tarjeta} mt-6 space-y-4 p-6`}>
        <Campo etiqueta="Nueva contraseña" id="c1" ayuda="Al menos 8 caracteres, con letras y números.">
          <input id="c1" type="password" autoComplete="new-password" className={input} value={clave} onChange={(e) => setClave(e.target.value)} aria-describedby="c-error" />
        </Campo>
        <Campo etiqueta="Repite la contraseña" id="c2">
          <input id="c2" type="password" autoComplete="new-password" className={input} value={repetir} onChange={(e) => setRepetir(e.target.value)} aria-describedby="c-error" />
        </Campo>
        <p id="c-error" role="alert" className="text-sm font-medium text-coral-700">{error}</p>
        <button type="submit" disabled={enviando} className={`${btn.primario} w-full`}><KeyRound className="size-5" aria-hidden="true" /> {enviando ? 'Guardando…' : 'Guardar y entrar'}</button>
        <button type="button" className={`${btn.fantasma} w-full`} onClick={async () => { await cerrarSesion(); limpiar(); navigate('/consultorio') }}>Salir</button>
      </form>
    </Marco>
  )
}
