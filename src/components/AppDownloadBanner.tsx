import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

const appUrl = import.meta.env.VITE_ANDROID_APK_URL as string | undefined

export function AppDownloadBanner() {
  const [visible, setVisible] = useState(false)
  const [downloadStarted, setDownloadStarted] = useState(false)

  useEffect(() => {
    if (!appUrl || typeof window === 'undefined') return

    const isAndroid = /Android/i.test(window.navigator.userAgent)
    const isAdmin = window.location.pathname.startsWith('/admin')

    // Do not use display-mode=standalone as proof that the native APK is
    // installed: the website may itself be running as a PWA or WebView.
    if (!isAndroid || isAdmin) return

    const timer = window.setTimeout(() => setVisible(true), 4500)
    return () => window.clearTimeout(timer)
  }, [])

  if (!visible || !appUrl) return null

  return (
    <div className="fixed bottom-24 right-3 z-[70] sm:bottom-6 sm:right-6">
      <a
        href={appUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setDownloadStarted(true)}
        className="glass glass-strong flex items-center gap-3 rounded-full border border-white/15 px-3 py-2.5 shadow-xl transition-transform duration-200 hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        aria-label="Download the AYO'S WEARS app"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass)] text-accent">
          <Download size={19} />
        </span>
        <span className="min-w-0 pr-2">
          <span className="block text-xs font-bold">
            AYO'S WEARS · {downloadStarted ? 'Retry Download' : 'Download App'}
          </span>
          <span className="mt-0.5 block text-[0.65rem] text-muted">
            {downloadStarted ? 'If it did not finish, tap to try again' : 'Your boutique, one tap away'}
          </span>
        </span>
        <Download size={16} className="shrink-0 text-accent" />
      </a>
    </div>
  )
}
