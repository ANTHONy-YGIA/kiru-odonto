import { useEffect, useState } from 'react'

/** Hora actual que se renueva cada `cadaMs` (por defecto 30 s): las pantallas abiertas no se quedan con una hora vieja. */
export function useAhora(cadaMs = 30000) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cadaMs)
    const alVolver = () => { if (document.visibilityState === 'visible') setAhora(Date.now()) }
    document.addEventListener('visibilitychange', alVolver)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', alVolver) }
  }, [cadaMs])
  return ahora
}
