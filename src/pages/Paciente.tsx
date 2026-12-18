import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { IlustracionPaso } from '../components/Ilustraciones'
import { Logo } from '../components/Logo'
import { btn, Campo, input, tarjeta } from '../components/ui'
import { portalAcceso } from '../data/repository'
import { toastError } from '../store/session'

const PASOS = [
  { n: 1 as const, t: 'Busca el recordatorio', d: 'Te lo enviamos por WhatsApp. Ahí está tu código de 4 dígitos.' },
  { n: 2 as const, t: 'Escribe tu DNI y el código', d: 'No necesitas contraseña ni crear una cuenta.' },
  { n: 3 as const, t: 'Revisa tu cita', d: 'Confírmala, pide cambiarla o mira tu tratamiento.' },
]

export function Paciente() {
  const navigate = useNavigate()
  const [dni, setDni] = useState('')
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^\d{8}$/.test(dni) || !/^\d{4}$/.test(codigo)) { setError('Escribe tu DNI (8 dígitos) y el código de 4 dígitos del recordatorio.'); return }
    setEnviando(true)
    try {
      const token = await portalAcceso(dni, codigo)
      if (token) navigate(`/p/${token}`)
      else setError('No encontramos una cita con ese DNI y código. Revisa los números o escríbenos por WhatsApp.')
    } catch (err) {
      toastError(err)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-dvh bg-lienzo">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/"><Logo alto={44} /></Link>
        <Link to="/" className={btn.fantasma}><ArrowLeft className="size-4" aria-hidden="true" /> Inicio</Link>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-4 pb-16 sm:px-6">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Ver mi cita</h1>
        <p className="mt-2 max-w-[52ch] text-lg text-stone-700">Si abriste el enlace del recordatorio de WhatsApp, ya entraste directo. Si no, sigue estos tres pasos.</p>

        <ol className="mt-8 grid gap-3 sm:grid-cols-3">
          {PASOS.map((p, i) => (
            <motion.li key={p.n} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              className={`${tarjeta} flex items-center gap-4 p-4 sm:flex-col sm:items-start sm:p-5`}>
              <IlustracionPaso paso={p.n} />
              <div>
                <p className="text-sm font-bold text-bio-700">Paso {p.n}</p>
                <p className="font-display text-lg font-semibold">{p.t}</p>
                <p className="text-sm text-stone-700">{p.d}</p>
              </div>
            </motion.li>
          ))}
        </ol>

        <form onSubmit={enviar} noValidate className={`${tarjeta} mt-6 grid max-w-xl gap-4 p-6`}>
          <Campo etiqueta="DNI" id="p-dni">
            <input id="p-dni" inputMode="numeric" autoComplete="off" maxLength={8} className={`${input} text-lg tracking-widest`} value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))} aria-describedby="p-error" />
          </Campo>
          <Campo etiqueta="Código de 4 dígitos" id="p-codigo" ayuda="Está en el mensaje de recordatorio de WhatsApp.">
            <input id="p-codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={4} className={`${input} text-lg tracking-[0.5em]`} value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} aria-describedby="p-error" />
          </Campo>
          <p id="p-error" role="alert" className="text-sm font-medium text-coral-700">{error}</p>
          <button type="submit" disabled={enviando} className={`${btn.primario} min-h-14 text-lg`}>{enviando ? 'Buscando tu cita…' : 'Ver mi cita'}</button>
        </form>
      </main>
    </div>
  )
}
