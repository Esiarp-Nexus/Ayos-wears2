import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import { Field } from '@/components/AuthShell'
import { seo } from '@/lib/seo'
import { formatDate } from '@/lib/format'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'

export const Route = createFileRoute('/admin/administrators')({
  head: () => seo({
    title: 'Administrators',
    description: 'Manage authorised AYO’S WEARS administrators.',
    path: '/admin/administrators',
    noindex: true,
  }),
  component: AdminAdministrators,
})

interface AdministratorRow {
  id: string | null
  email: string
  fullName: string
  status: 'primary' | 'active' | 'pending_registration'
  createdAt: string | null
}

interface InvitationRow {
  email: string
  status: 'pending' | 'accepted' | 'revoked'
  invitedAt: string
  acceptedAt: string | null
  revokedAt: string | null
}

function AdminAdministrators() {
  const [administrators, setAdministrators] = useState<AdministratorRow[]>([])
  const [invitations, setInvitations] = useState<InvitationRow[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    setMessage('')
    if (!isSupabaseConfigured) {
      setAdministrators([])
      setInvitations([])
      setLoading(false)
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) {
      setError('Supabase is unavailable.')
      setLoading(false)
      return
    }
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData.session?.access_token
    if (!token) {
      setError('Please sign in again.')
      setLoading(false)
      return
    }
    try {
      const response = await fetch('/api/admin/administrators', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const result = await response.json().catch(() => ({ message: 'Administrator records could not be loaded' }))
      if (!response.ok) {
        setError(result.message || 'Administrator records could not be loaded')
      } else {
        setAdministrators((result.administrators || []) as AdministratorRow[])
        setInvitations((result.invitations || []) as InvitationRow[])
      }
    } catch {
      setError('Administrator records could not be loaded')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    if (!email) {
      setError('Enter the administrator email address.')
      return
    }
    setBusy(email)
    setError('')
    setMessage('')
    const supabase = getSupabaseClient()
    if (!supabase) {
      setError('Supabase is unavailable.')
      setBusy('')
      return
    }
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData.session?.access_token
    if (!token) {
      setError('Please sign in again.')
      setBusy('')
      return
    }
    try {
      const response = await fetch('/api/admin/administrators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email }),
      })
      const result = await response.json().catch(() => ({ message: 'Administrator could not be added or invited' }))
      if (!response.ok) {
        setError(result.message || 'Administrator could not be added or invited')
      } else {
        setMessage(result.status === 'active'
          ? `${email} now has administrator access.`
          : `Invitation saved for ${email}. Access activates when they register with this exact verified email.`)
        event.currentTarget.reset()
        await load()
      }
    } catch {
      setError('Administrator could not be added or invited')
    } finally {
      setBusy('')
    }
  }

  async function revoke(email: string) {
    if (email.toLowerCase() === 'praisejahayodeji@gmail.com') return
    if (!window.confirm(`Revoke administrator access for ${email}?`)) return
    setBusy(email)
    setError('')
    setMessage('')
    const supabase = getSupabaseClient()
    if (!supabase) {
      setError('Supabase is unavailable.')
      setBusy('')
      return
    }
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData.session?.access_token
    if (!token) {
      setError('Please sign in again.')
      setBusy('')
      return
    }
    try {
      const response = await fetch('/api/admin/administrators', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email }),
      })
      const result = await response.json().catch(() => ({ message: 'Administrator access could not be revoked' }))
      if (!response.ok) {
        setError(result.message || 'Administrator access could not be revoked')
      } else {
        setMessage(`Administrator access revoked for ${email}.`)
        await load()
      }
    } catch {
      setError('Administrator access could not be revoked')
    } finally {
      setBusy('')
    }
  }

  return (
    <div>
      <header>
        <p className="eyebrow">Access control</p>
        <h1 className="display mt-2 text-5xl">Administrators</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Add authorised administrators or revoke access. The primary administrator is protected.
        </p>
      </header>

      {isPreviewMode && (
        <p className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-300">
          Preview mode — administrator management requires a configured Supabase project.
        </p>
      )}
      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
      {message && <p role="status" className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">{message}</p>}

      {isSupabaseConfigured && (
        <form onSubmit={invite} className="glass mt-6 grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-end sm:p-6" noValidate>
          <Field label="Administrator email" id="email" name="email" type="email" autoComplete="email" placeholder="admin@example.com" required />
          <button type="submit" className="btn btn-primary !min-h-11" disabled={loading || Boolean(busy)}>
            {busy ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
            Add or invite
          </button>
        </form>
      )}

      {loading ? (
        <div className="grid min-h-64 place-items-center" role="status" aria-label="Loading administrators">
          <Loader2 className="animate-spin text-accent" />
        </div>
      ) : (
        <section className="mt-6 space-y-3" aria-label="Administrator accounts">
          {administrators.map((administrator) => {
            const primary = administrator.status === 'primary'
            const pending = administrator.status === 'pending_registration'
            return (
              <article key={administrator.email} className="glass flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                <div>
                  <p className="font-bold">{administrator.email}</p>
                  {administrator.fullName && <p className="mt-1 text-sm text-muted">{administrator.fullName}</p>}
                  <p className="mt-1 text-xs text-muted">
                    {primary ? 'Primary administrator' : pending ? 'Primary account pending registration' : 'Active administrator'}
                    {administrator.createdAt ? ` · Added ${formatDate(administrator.createdAt)}` : ''}
                  </p>
                </div>
                {!primary && !pending && (
                  <button type="button" className="btn btn-glass !min-h-10 text-rose-400" disabled={Boolean(busy)} onClick={() => revoke(administrator.email)}>
                    <Trash2 size={16} /> Revoke
                  </button>
                )}
              </article>
            )
          })}

          {invitations.map((invitation) => (
            <article key={invitation.email} className="glass flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
              <div>
                <p className="font-bold">{invitation.email}</p>
                <p className="mt-1 text-xs text-muted">
                  {invitation.status === 'pending'
                    ? `Invitation pending · Invited ${formatDate(invitation.invitedAt)}`
                    : invitation.status === 'accepted'
                      ? `Invitation accepted · ${invitation.acceptedAt ? formatDate(invitation.acceptedAt) : ''}`
                      : `Invitation revoked · ${invitation.revokedAt ? formatDate(invitation.revokedAt) : ''}`}
                </p>
              </div>
              <button type="button" className="btn btn-glass !min-h-10" disabled={Boolean(busy)} onClick={() => revoke(invitation.email)}>
                <Trash2 size={16} /> {invitation.status === 'pending' ? 'Cancel' : 'Remove'}
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
