import { FlaskConical, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ilustracion } from '../components/Ilustraciones'
import { Logo } from '../components/Logo'
import { btn } from '../components/ui'
import { iniciarDemo } from '../data/repository'
import { useSesion } from '../store/session'

/**
 * Ruta /demo: no está enlazada desde ninguna parte. Es solo para evaluadores.
 * Entra con una sesión anónima a un consultorio de ejemplo propio, con datos ficticios.
 */
export function Demo() {
  const navigate = useNavigate()
  const cargar = useSesion((s) => s.cargar)
  const [error, setError] = useState('')
  const iniciado = useRef(false)

  async function entrar() {
    setError('')
    try {
      await iniciarDemo()
      await cargar()
      navigate('/app/hoy', { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo preparar la demostración.')
    }
  }

  useEffect(() => {
    if (iniciado.current) return
    iniciado.current = true
    void entrar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo alto={52} />
      <p className="inline-flex items-center gap-2 rounded-full bg-sol-300 px-4 py-1.5 text-sm font-bold text-bio-950">
        <FlaskConical className="size-4" aria-hidden="true" /> Modo demostración · datos ficticios
      </p>
      {error ? (
        <>
          <Ilustracion nombre="error" />
          <h1 className="text-2xl font-semibold">No se pudo preparar la demostración</h1>
          <p role="alert" className="text-stone-700">{error}</p>
          <button type="button" className={btn.primario} onClick={entrar}>Intentar otra vez</button>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Preparando tu consultorio de ejemplo…</h1>
          <p className="text-stone-700">Cada evaluador recibe sus propios pacientes y citas ficticias. Nadie más ve tus cambios.</p>
          <Loader2 className="size-8 animate-spin text-bio-600" aria-hidden="true" />
          <span role="status" className="sr-only">Cargando la demostración</span>
        </>
      )}
    </main>
  )
}
