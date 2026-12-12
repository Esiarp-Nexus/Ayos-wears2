import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { AuthShell } from '@/components/AuthShell'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/auth/callback')({
  head: () => seo({ title: 'Confirming your account', description: "Complete your AYO'S WEARS account authentication.", path: '/auth/callback', noindex: true }),
  component: AuthCallback,
})

function AuthCallback() {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const completeAuthentication = async () => {
      const supabase = getSupabaseClient()
      if (!isSupabaseConfigured || !supabase) {
        setError('Account verification is unavailable. Please try again later.')
        return
      }

      const params = new URLSearchParams(window.location.search)
      const next = params.get('next') === '/reset-password' ? '/reset-password' : '/shop'
      const code = params.get('code')
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
        if (exchangeError) {
          if (active) setError('This authentication link is invalid or has expired. Request a new link and try again.')
          return
        }
      }

      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active) return
      if (sessionError || !data.session) {
        setError('This authentication link is invalid or has expired. Request a new link and try again.')
        return
      }

      await navigate({ to: next, replace: true })
    }

    void completeAuthentication().catch((cause: unknown) => {
      console.error('Authentication callback failed:', cause)
      if (active) setError('Account verification could not be completed. Request a new link and try again.')
    })
    return () => {
      active = false
    }
  }, [navigate])

  return (
    <AuthShell image="/img/traditional-men.png" imageAlt="AYO'S WEARS bespoke Nigerian fashion" quote="Your next chapter, beautifully tailored.">
      <div className="glass glass-strong p-6 text-center sm:p-8">
        <p className="eyebrow">Account security</p>
        <h1 className="display mt-2 text-4xl">{error ? 'Link could not be confirmed' : 'Confirming your account'}</h1>
        {error ? (
          <>
            <p role="alert" className="mt-4 text-sm text-rose-400">{error}</p>
            <Link to="/login" className="btn btn-primary mt-6 w-full">Return to sign in</Link>
          </>
        ) : (
          <p role="status" className="mt-4 text-sm text-muted">Please wait while we securely complete your sign-in.</p>
        )}
      </div>
    </AuthShell>
  )
}
