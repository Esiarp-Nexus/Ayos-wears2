import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { AuthShell, Field } from '@/components/AuthShell'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'

export const Route = createFileRoute('/reset-password')({
  head: () => seo({ title: 'Set a new password', description: "Choose a new password for your AYO'S WEARS account.", path: '/reset-password', noindex: true }),
  component: ResetPassword,
})

function ResetPassword() {
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const { updatePassword } = useStore()

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const pw = String(f.get('password'))
    if (pw.length < 8) return setError('Use at least 8 characters.')
    if (pw !== String(f.get('confirm'))) return setError('The passwords do not match.')
    setError('')
    setBusy(true)
    const result = await updatePassword(pw)
    setBusy(false)
    if (!result.ok) return setError(result.message)
    setDone(true)
  }

  return (
    <AuthShell image="/img/agbada-white.png" imageAlt="Man in an ivory grand agbada by AYO'S WEARS" quote="Elegance is in the details.">
      <div className="glass glass-strong animate-rise p-6 sm:p-8">
        <p className="eyebrow">Account security</p>
        <h1 className="display mt-2 text-4xl">Set a new password</h1>
        {done ? (
          <div className="mt-6 space-y-4 text-center">
            <CircleCheck size={40} className="mx-auto text-accent" />
            <p className="text-sm text-muted">Your new password is ready. Sign in to continue shopping.</p>
            <Link to="/login" className="btn btn-primary w-full">
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <Field label="New password" id="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" />
            <Field label="Confirm password" id="confirm" type="password" autoComplete="new-password" placeholder="Repeat your new password" />
            {error && (
              <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-400">
                {error}
              </p>
            )}
            <button className="btn btn-primary w-full" disabled={busy}>Update password</button>
          </form>
        )}
      </div>
    </AuthShell>
  )
}
