import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'

const apkUrl = import.meta.env.VITE_ANDROID_APK_URL as string | undefined
const dismissedKey = 'ayos-android-app-prompt-dismissed-v1'

export function AppDownloadBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!apkUrl || typeof window === 'undefined') return

    const isAndroid = /Android/i.test(window.navigator.userAgent)
    const isInstalled = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    const isAdmin = window.location.pathname.startsWith('/admin')
    const wasDismissed = window.localStorage.getItem(dismissedKey) === '1'

    if (!isAndroid || isInstalled || isAdmin || wasDismissed) return

    const timer = window.setTimeout(() => setVisible(true), 4500)
    return () => window.clearTimeout(timer)
  }, [])

  if (!visible || !apkUrl) return null

  function dismiss() {
    window.localStorage.setItem(dismissedKey, '1')
    setVisible(false)
  }

  return (
    <aside
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-lg rounded-2xl border border-[var(--glass-border)] bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] p-4 shadow-2xl backdrop-blur-xl"
      role="dialog"
      aria-label="Download the AYO'S WEARS Android app"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[var(--glass-border)] bg-[var(--glass)] text-accent">
          <Download size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">AYO'S WEARS · Android app</p>
          <h2 className="mt-1 font-serif text-xl leading-tight">Your boutique, one tap away.</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Download our Android app for convenient access to collections, orders and updates.
          </p>
          <a
            href={apkUrl}
            download
            className="btn btn-primary mt-3 min-h-10 w-full text-sm"
            onClick={dismiss}
          >
            Download APK <Download size={15} />
          </a>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="icon-btn h-8 w-8 shrink-0"
          aria-label="Dismiss app download prompt"
        >
          <X size={15} />
        </button>
      </div>
    </aside>
  )
}
