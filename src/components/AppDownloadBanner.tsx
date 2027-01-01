import { useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useStore } from '@/lib/store'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const DAILY_WINDOW_MS = 10 * 60 * 1000
const STORAGE_KEY = 'ayos-pwa-install-window-v2'

type InstallWindow = { day: string; startedAt: number; dismissed?: boolean }

function localDay() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function AppDownloadBanner() {
  const { customer, hydrated, isAdministrator } = useStore()
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    if (isStandalone) return

    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }

    const handleInstallAvailable = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }

    const handleInstalled = () => {
      setVisible(false)
      setInstallPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleInstallAvailable)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallAvailable)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  useEffect(() => {
    setVisible(false)
    if (!hydrated || !customer?.id || isAdministrator || !installPrompt) return

    let record: InstallWindow | null = null
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      record = raw ? JSON.parse(raw) as InstallWindow : null
    } catch {
      record = null
    }

    const today = localDay()
    if (!record || record.day !== today) {
      record = { day: today, startedAt: Date.now() }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(record)) } catch { /* optional */ }
    }
    if (record.dismissed) return

    const remaining = DAILY_WINDOW_MS - (Date.now() - record.startedAt)
    if (remaining <= 0) return

    setVisible(true)
    const timer = window.setTimeout(() => setVisible(false), remaining)
    return () => window.clearTimeout(timer)
  }, [customer?.id, hydrated, isAdministrator, installPrompt])

  const dismissForToday = () => {
    setVisible(false)
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const record = raw ? JSON.parse(raw) as InstallWindow : null
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        day: localDay(),
        startedAt: record?.day === localDay() ? record.startedAt : Date.now(),
        dismissed: true,
      }))
    } catch {
      // Dismiss the card for this page view even when storage is unavailable.
    }
  }

  const install = async () => {
    if (!installPrompt) return
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      setInstallPrompt(null)
      if (choice.outcome === 'accepted') setVisible(false)
    } catch {
      setInstallPrompt(null)
      setVisible(false)
    }
  }

  if (!visible || !installPrompt || !hydrated || !customer?.id || isAdministrator) return null

  return (
    <div
      className="fixed left-1/2 top-14 z-[90] w-[min(92vw,440px)] -translate-x-1/2"
      onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null }}
      onTouchEnd={(event) => {
        const endX = event.changedTouches[0]?.clientX
        if (touchStartX.current !== null && endX !== undefined && Math.abs(endX - touchStartX.current) > 65) {
          dismissForToday()
        }
        touchStartX.current = null
      }}
    >
      <div className="glass glass-strong flex items-center gap-3 rounded-2xl border border-white/15 bg-[var(--glass)] px-3 py-3 shadow-2xl backdrop-blur-2xl">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--glass)] text-accent">
          <Download size={20} />
        </span>
        <button type="button" onClick={install} className="min-w-0 flex-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
          <span className="block text-sm font-bold">Install AYO'S WEARS</span>
          <span className="mt-0.5 block text-xs text-muted">Install the app on your home screen</span>
        </button>
        <button type="button" onClick={dismissForToday} aria-label="Dismiss install suggestion for today" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-white/10">
          <X size={18} />
        </button>
      </div>
    </div>
  )
}
