import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configurado = Boolean(url && key)

// Solo src/data/repository.ts debe importar este cliente.
export const supabase = createClient(url ?? 'https://falta-configurar.supabase.co', key ?? 'falta-configurar', {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'kiru-auth' },
})
