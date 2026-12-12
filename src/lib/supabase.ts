import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)
export const isPreviewMode = import.meta.env.DEV && !isSupabaseConfigured

let client: SupabaseClient | null = null

export function getSupabaseClient() {
  if (!isSupabaseConfigured || typeof window === 'undefined') return null
  if (!client) client = createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true } })
  return client
}
