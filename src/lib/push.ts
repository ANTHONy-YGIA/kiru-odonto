// Web Push e instalación de la PWA para el portal del paciente.
import { guardarSuscripcionPush } from '../data/repository'

// Clave pública VAPID (es pública por diseño; la privada vive en Supabase Vault).
export const VAPID_PUBLICA = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)
  ?? 'BAH5q2MNBYQ7YxdMKZ2uvfp1GDNVUr6zlSVOG-OcSz4QzPdA25kVXS6FJJSuN9j_iaJ07MKrhQwXbhyvsx4Au2M'

interface EventoInstalacion extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let eventoInstalacion: EventoInstalacion | null = null
const oyentes = new Set<() => void>()

export function capturarInstalacion() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    eventoInstalacion = e as EventoInstalacion
    oyentes.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => { eventoInstalacion = null; oyentes.forEach((f) => f()) })
}
export const puedeInstalar = () => !!eventoInstalacion
export const alCambiarInstalacion = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }
export async function instalar() {
  if (!eventoInstalacion) return false
  await eventoInstalacion.prompt()
  const r = await eventoInstalacion.userChoice
  eventoInstalacion = null
  oyentes.forEach((f) => f())
  return r.outcome === 'accepted'
}

export const appInstalada = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const pushDisponible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function claveBytes(base64: string) {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4)
  const b = atob((base64 + relleno).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(b, (c) => c.charCodeAt(0))
}

export async function estadoAvisos(): Promise<'activos' | 'bloqueados' | 'inactivos' | 'no_disponible'> {
  if (!pushDisponible()) return 'no_disponible'
  if (Notification.permission === 'denied') return 'bloqueados'
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  return sub && Notification.permission === 'granted' ? 'activos' : 'inactivos'
}

/** Pide permiso, suscribe este dispositivo y guarda la suscripción para el paciente de la sesión. */
export async function activarAvisos(): Promise<'activos' | 'bloqueados' | 'no_disponible'> {
  if (!pushDisponible()) return 'no_disponible'
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return 'bloqueados'
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveBytes(VAPID_PUBLICA) }))
  await guardarSuscripcionPush(sub.toJSON())
  return 'activos'
}
