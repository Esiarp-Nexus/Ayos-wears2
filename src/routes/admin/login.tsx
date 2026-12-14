import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react'
import { AuthShell, Field } from '@/components/AuthShell'
import { seo } from '@/lib/seo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured, setDefaultAuthPersistence } from '@/lib/supabase'

export const Route = createFileRoute('/admin/login')({
  head: () => seo({ title: 'Administrator Login', description: "Secure administrator access for AYO'S WEARS.", path: '/admin/login', noindex: true }),
  component: AdminLogin,
})

function AdminLogin() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email')).trim()
    const password = String(f.get('password'))
    if (!email.includes('@')) return setError('Enter the administrator email address.')
    if (password.length < 8) return setError('Enter the administrator password.')
    setBusy(true)
    setError('')

    if (isPreviewMode) {
      await navigate({ to: '/admin' })
      return
    }
    if (!isSupabaseConfigured) {
      setBusy(false)
      setError('Administrator login is unavailable. Configure Supabase first.')
      return
    }

    const supabase = getSupabaseClient()
    if (!supabase) {
      setBusy(false)
      setError('Administrator authentication is unavailable.')
      return
    }

    setDefaultAuthPersistence()
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) {
      setBusy(false)
      setError(signInError.message)
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle()

    if (profileError || profile?.role !== 'administrator') {
      await supabase.auth.signOut()
      setBusy(false)
      setError('This account is not authorized as an administrator.')
      return
    }

    await navigate({ to: '/admin' })
  }

  return (
    <AuthShell image="/img/traditional-men.png" imageAlt="Man in a midnight aso-oke buba and sokoto" quote="Run the house with quiet authority.">
      <div className="glass glass-strong animate-rise p-6 sm:p-8">
        <span className="btn-primary grid h-12 w-12 place-items-center rounded-2xl">
          <ShieldCheck size={22} />
        </span>
        <p className="eyebrow mt-5">Administrator</p>
        <h1 className="display mt-2 text-4xl">Control centre</h1>
        <p className="mt-2 text-sm text-muted">Restricted to authorised AYO&rsquo;S WEARS administrators. There is no public administrator registration.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          <Field label="Administrator email" id="email" type="email" autoComplete="username" placeholder="admin@ayoswears.com" />
          <Field label="Password" id="password" type="password" autoComplete="current-password" placeholder="••••••••" />
          {error && (
            <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-400">
              {error}
            </p>
          )}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={16} />} Sign in securely
          </button>
        </form>
      </div>
      <p className="mt-4 px-2 text-center text-xs text-muted">Preview build — administrator credentials are verified once secure accounts go live.</p>
    </AuthShell>
  )
}
