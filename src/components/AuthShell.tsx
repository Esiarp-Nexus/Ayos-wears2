import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { ThemeToggle, Wordmark } from './Brand'
import { Photo } from './Photo'

export function AuthShell({ image, imageAlt, quote, children }: { image: string; imageAlt: string; quote: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-7xl gap-6 p-4 sm:p-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:p-10">
      <aside className="glass relative hidden overflow-hidden !rounded-[2rem] lg:block">
        <Photo src={image} alt={imageAlt} widths={[640, 900]} sizes="45vw" ratio={0.8} position="top" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-[#071b35]/90 via-[#071b35]/10 to-transparent" />
        <p className="display absolute inset-x-10 bottom-10 text-4xl text-[#f5f8fc]">&ldquo;{quote}&rdquo;</p>
      </aside>
      <section className="flex flex-col">
        <header className="flex items-center justify-between py-2">
          <Link to="/" className="icon-btn" aria-label="Back to entry page">
            <ArrowLeft size={18} />
          </Link>
          <Wordmark size="sm" />
          <ThemeToggle />
        </header>
        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </section>
    </main>
  )
}

export function Field({
  label,
  id,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} name={id} className="field" {...props} />
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  )
}
