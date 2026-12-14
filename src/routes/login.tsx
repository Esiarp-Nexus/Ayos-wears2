import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import { AuthShell, Field } from '@/components/AuthShell'
import { useStore } from '@/lib/store'
import { seo } from '@/lib/seo'
import { isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'

type Mode = 'signin' | 'register' | 'forgot'

export const Route = createFileRoute('/login')({
  head: () =>
    seo({
      title: 'Customer Login',
      description: "Sign in or create your AYO'S WEARS account to shop bespoke Nigerian fashion, checkout securely and track your orders.",
      path: '/login',
    }),
  component: CustomerAuth,
})

function CustomerAuth() {
  const [mode, setMode] = useState<Mode>('signin')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const { signIn, register, resetPassword, notify } = useStore()
  const navigate = useNavigate()

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email') ?? '').trim()
    const password = String(f.get('password') ?? '')
    const rememberMe = f.get('rememberMe') === 'on'
    if (mode === 'forgot') {
      if (!email) {
        setBusy(false)
        return setError('Enter the email address on your account.')
      }
      const result = await resetPassword(email)
      setBusy(false)
      if (!result.ok) return setError(result.message)
      setSent(true)
      return
    }
    if (password.length < 8) {
      setBusy(false)
      return setError('Passwords are at least 8 characters.')
    }
    if (mode === 'register') {
      const name = String(f.get('name') ?? '').trim()
      const phone = String(f.get('phone') ?? '').trim()
      if (name.length < 2) {
        setBusy(false)
        return setError('Please enter your full name.')
      }
      if (!/^\+?[\d\s-]{10,16}$/.test(phone)) {
        setBusy(false)
        return setError('Enter a valid phone number, e.g. +234 803 123 4567.')
      }
      const result = await register({ name, email, phone, password })
      setBusy(false)
      if (!result.ok) return setError(result.message)
      if (result.message.startsWith('Check your email')) {
        setError(result.message)
        return
      }
      notify(`Welcome to AYO'S WEARS, ${name.split(' ')[0]}`)
    } else {
      const result = await signIn(email, password, rememberMe)
      setBusy(false)
      if (!result.ok) return setError(result.message)
      notify('Signed in')
    }
    await navigate({ to: '/shop' })
  }

  const titles: Record<Mode, [string, string]> = {
    signin: ['Welcome back', 'Sign in to continue to your boutique.'],
    register: ['Create your account', 'Create a secure account for your boutique.'],
    forgot: ['Reset your password', "Enter your email and we'll send you a secure reset link."],
  }

  return (
    <AuthShell image="/img/senator-navy.png" imageAlt="A refined midnight navy Nigerian menswear look by AYO'S WEARS" quote="Tailored with purpose. Worn with distinction.">
      <div className="glass glass-strong animate-rise p-6 sm:p-8">
        {mode !== 'forgot' && (
          <div className="mb-7 grid grid-cols-2 gap-1 rounded-full border border-line p-1" role="tablist" aria-label="Account access">
            {(['signin', 'register'] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m)
                  setError('')
                }}
                className="chip justify-center !border-0"
                data-active={mode === m}
              >
                {m === 'signin' ? 'Sign in' : 'Register'}
              </button>
            ))}
          </div>
        )}
        <p className="eyebrow">Customer</p>
        <h1 className="display mt-2 text-4xl">{titles[mode][0]}</h1>
        <p className="mt-2 text-sm text-muted">{titles[mode][1]}</p>

        {sent && mode === 'forgot' ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-2xl border border-line p-4 text-sm">
              Check your email for a secure link to choose a new password.
            </p>
            <Link to="/reset-password" className="btn btn-primary w-full">
              Open reset screen <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            {mode === 'register' && <Field label="Full name" id="name" autoComplete="name" placeholder="Adaeze Okafor" required />}
            <Field label="Email address" id="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            {mode === 'register' && <Field label="Phone number" id="phone" type="tel" autoComplete="tel" placeholder="+234 803 123 4567" required />}
            {mode === 'signin' && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line px-3 py-3">
                <input name="rememberMe" type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
                <span className="flex-1">
                  <span className="block text-sm font-semibold">Remember me</span>
                  <span className="mt-0.5 block text-xs text-muted">Keep me signed in for up to 3 days on this device.</span>
                </span>
              </label>
            )}
            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="label">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button type="button" onClick={() => setMode('forgot')} className="mb-1.5 text-xs font-semibold text-accent">
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    className="field pr-12"
                    placeholder="At least 8 characters"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-400">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : null}
              {mode === 'signin' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Send reset link'}
            </button>
            {mode === 'forgot' && (
              <button type="button" onClick={() => setMode('signin')} className="btn btn-glass w-full">
                Back to sign in
              </button>
            )}
          </form>
        )}
      </div>
      {!isSupabaseConfigured && (
        <p className="mt-4 px-2 text-center text-xs text-muted">
          {isPreviewMode ? 'Preview mode — account details stay on this device.' : 'Secure customer accounts are unavailable until Supabase is configured.'}
        </p>
      )}
    </AuthShell>
  )
}
