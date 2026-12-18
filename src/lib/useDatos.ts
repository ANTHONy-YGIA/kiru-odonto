import { useCallback, useEffect, useRef, useState } from 'react'
import { suscribirCitas } from '../data/repository'

/** Carga datos y los recarga cuando cambian (eventos locales y Realtime de citas). */
export function useDatos<T>(cargar: () => Promise<T>, deps: unknown[], opts: { realtime?: boolean } = {}) {
  const [datos, setDatos] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const ref = useRef(cargar)
  ref.current = cargar

  const recargar = useCallback(() => {
    ref.current().then((d) => { setDatos(d); setError(null) })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos.'))
  }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { recargar() }, deps)

  useEffect(() => {
    window.addEventListener('kiru:datos', recargar)
    const fuera = opts.realtime ? suscribirCitas(recargar) : undefined
    return () => { window.removeEventListener('kiru:datos', recargar); fuera?.() }
  }, [recargar, opts.realtime])

  return { datos, error, recargar, setDatos }
}
