import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)
export const isPreviewMode = import.meta.env.DEV && !isSupabaseConfigured

const AUTH_MODE_KEY = 'ayos-auth-persistence'
const AUTH_EXPIRY_KEY = 'ayos-auth-expires-at'
const REMEMBER_DURATION_MS = 3 * 24 * 60 * 60 * 1000

function authStorageKey() {
  if (!url) return null
  try {
    return `sb-${new URL(url).hostname.split('.')[0]}-auth-token`
  } catch {
    return null
  }
}

/** Return authentication to the default persistent policy for administrator sign-in. */
export function setDefaultAuthPersistence() {
  if (typeof window === 'undefined') return
  try {
    if (rememberExpiryTimer !== undefined) window.clearTimeout(rememberExpiryTimer)
    rememberExpiryTimer = undefined
    const key = authStorageKey()
    if (key) {
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
    }
    window.localStorage.removeItem(AUTH_MODE_KEY)
    window.localStorage.removeItem(AUTH_EXPIRY_KEY)
  } catch {
    // Browser storage may be unavailable.
  }
}

/** Select session-only storage or a three-day remembered customer session before sign-in. */
export function setCustomerAuthPersistence(rememberMe: boolean) {
  if (typeof window === 'undefined') return
  try {
    const key = authStorageKey()
    if (rememberExpiryTimer !== undefined) window.clearTimeout(rememberExpiryTimer)
    rememberExpiryTimer = undefined
    if (rememberMe) {
      window.sessionStorage.removeItem(key || '')
      window.localStorage.setItem(AUTH_MODE_KEY, 'remember')
      const expiresAt = Date.now() + REMEMBER_DURATION_MS
      window.localStorage.setItem(AUTH_EXPIRY_KEY, String(expiresAt))
      rememberExpiryTimer = window.setTimeout(() => {
        if (Number(window.localStorage.getItem(AUTH_EXPIRY_KEY)) !== expiresAt) return
        window.localStorage.removeItem(AUTH_EXPIRY_KEY)
        window.localStorage.removeItem(AUTH_MODE_KEY)
        void client?.auth.signOut({ scope: 'local' })
      }, REMEMBER_DURATION_MS)
    } else {
      if (key) {
        window.localStorage.removeItem(key)
        window.sessionStorage.removeItem(key)
      }
      window.localStorage.setItem(AUTH_MODE_KEY, 'session')
      window.localStorage.removeItem(AUTH_EXPIRY_KEY)
    }
  } catch {
    // If browser storage is unavailable, Supabase reports the sign-in/storage failure.
  }
}

const authStorage = {
  getItem(key: string) {
    if (typeof window === 'undefined') return null
    try {
      const mode = window.localStorage.getItem(AUTH_MODE_KEY)
      if (mode === 'session') return window.sessionStorage.getItem(key)
      if (mode === 'remember') {
        const expiresAt = Number(window.localStorage.getItem(AUTH_EXPIRY_KEY))
        if (!expiresAt || Date.now() >= expiresAt) {
          window.localStorage.removeItem(key)
          window.localStorage.removeItem(AUTH_MODE_KEY)
          window.localStorage.removeItem(AUTH_EXPIRY_KEY)
          return null
        }
      }
      // Keep existing sessions working until the customer next signs in.
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key: string, value: string) {
    if (typeof window === 'undefined') return
    try {
      if (window.localStorage.getItem(AUTH_MODE_KEY) === 'session') {
        window.sessionStorage.setItem(key, value)
      } else {
        window.localStorage.setItem(key, value)
      }
    } catch {
      // Supabase Auth will surface a storage error if persistence is unavailable.
    }
  },
  removeItem(key: string) {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
      window.localStorage.removeItem(AUTH_MODE_KEY)
      window.localStorage.removeItem(AUTH_EXPIRY_KEY)
    } catch {
      // Storage may be disabled in private browsing.
    }
  },
}

let client: SupabaseClient | null = null
let rememberExpiryTimer: number | undefined

export function getSupabaseClient() {
  if (!isSupabaseConfigured || typeof window === 'undefined') return null
  if (!client) client = createClient(url!, anonKey!, {
    auth: { persistSession: true, autoRefreshToken: true, storage: authStorage },
  })
  return client
}
