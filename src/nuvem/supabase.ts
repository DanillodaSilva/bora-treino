import { Capacitor } from '@capacitor/core'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const nuvemConfigurada = Boolean(url && chave)

let cliente: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  if (!url || !chave) throw new Error('Configuração da nuvem ausente.')
  cliente ??= createClient(url, chave, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: !Capacitor.isNativePlatform(),
      storageKey: 'bora-conta',
    },
  })
  return cliente
}
