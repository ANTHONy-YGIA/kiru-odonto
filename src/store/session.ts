import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { obtenerPerfil, obtenerSesion } from '../data/repository'
import type { Consultorio, Perfil } from '../types'

type EstadoSesion = 'cargando' | 'sin_sesion' | 'sin_consultorio' | 'listo'

interface SesionState {
  estado: EstadoSesion
  perfil: Perfil | null
  consultorio: Consultorio | null
  cargar: () => Promise<void>
  limpiar: () => void
}

export const useSesion = create<SesionState>()(
  persist(
    (set) => ({
      estado: 'cargando',
      perfil: null,
      consultorio: null,
      cargar: async () => {
        try {
          const r = await obtenerPerfil()
          if (!r) {
            const s = await obtenerSesion()
            set({ estado: s ? 'sin_consultorio' : 'sin_sesion', perfil: null, consultorio: null })
            return
          }
          set({ estado: 'listo', perfil: r.perfil, consultorio: r.consultorio })
        } catch {
          set({ estado: 'sin_sesion', perfil: null, consultorio: null })
        }
      },
      limpiar: () => set({ estado: 'sin_sesion', perfil: null, consultorio: null }),
    }),
    // Se guarda en el dispositivo para mostrar el consultorio al instante (y sin conexión).
    { name: 'kiru-sesion', partialize: (s) => ({ perfil: s.perfil, consultorio: s.consultorio }) },
  ),
)

interface Toast {
  id: number
  texto: string
  tipo: 'ok' | 'error'
  deshacer?: () => void
}

interface ToastState {
  toasts: Toast[]
  mostrar: (texto: string, opts?: { tipo?: 'ok' | 'error'; deshacer?: () => void }) => void
  cerrar: (id: number) => void
}

export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  mostrar: (texto, opts) => {
    const id = Date.now() + Math.random()
    set({ toasts: [...get().toasts.slice(-2), { id, texto, tipo: opts?.tipo ?? 'ok', deshacer: opts?.deshacer }] })
    setTimeout(() => get().cerrar(id), opts?.deshacer ? 7000 : 4500)
  },
  cerrar: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}))

export const toast = (texto: string, opts?: { tipo?: 'ok' | 'error'; deshacer?: () => void }) =>
  useToasts.getState().mostrar(texto, opts)

export const toastError = (e: unknown) =>
  toast(e instanceof Error ? e.message : 'Algo no salió bien. Inténtalo otra vez.', { tipo: 'error' })
