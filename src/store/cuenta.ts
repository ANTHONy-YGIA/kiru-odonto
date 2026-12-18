import { create } from 'zustand'
import { escucharSesion, tipoCuenta, type TipoCuenta } from '../data/repository'

/** Quién está navegando el sitio público (para la cabecera: Iniciar sesión / Crear cuenta o Mi portal). */
interface CuentaState {
  listo: boolean
  tipo: TipoCuenta
  nombre: string
  cargar: () => Promise<void>
}

export const useCuenta = create<CuentaState>((set) => ({
  listo: false,
  tipo: null,
  nombre: '',
  cargar: async () => {
    try {
      const r = await tipoCuenta()
      set({ listo: true, ...r })
    } catch {
      set({ listo: true, tipo: null, nombre: '' })
    }
  },
}))

escucharSesion(() => { void useCuenta.getState().cargar() })
