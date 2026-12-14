import { Link, Outlet, createFileRoute, useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { BarChart3, Boxes, Eye, LayoutGrid, LogOut, Package, Settings, ShieldCheck, Users, Crown } from 'lucide-react'
import { ThemeToggle, Wordmark } from '@/components/Brand'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/admin')({
  head: () => seo({ title: 'Administrator Control Centre', description: 'Secure AYO’S WEARS administration.', path: '/admin', noindex: true }),
  component: AdminLayout,
})

const adminNav = [
  { to: '/admin', label: 'Overview', icon: BarChart3, exact: true },
  { to: '/admin/products', label: 'Products', icon: Boxes },
  { to: '/admin/categories', label: 'Categories', icon: LayoutGrid },
  { to: '/admin/orders', label: 'Orders', icon: Package },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/brand', label: 'Brand & Team', icon: Crown },
  { to: '/admin/administrators', label: 'Administrators', icon: ShieldCheck },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
] as const

function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState(isPreviewMode)
  const [checking, setChecking] = useState(isSupabaseConfigured)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    if (location.pathname === '/admin/login') return
    if (!isSupabaseConfigured) {
      setAuthorized(isPreviewMode)
      setChecking(false)
      return
    }

    const supabase = getSupabaseClient()
    if (!supabase) {
      setAuthorized(false)
      setChecking(false)
      return
    }

    let active = true
    let verification = 0
    const verify = async (session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session'] | null) => {
      const currentVerification = ++verification
      setChecking(true)
      setAuthError('')
      if (!session) {
        if (!active || currentVerification !== verification) return
        setAuthorized(false)
        setChecking(false)
        await navigate({ to: '/admin/login', replace: true })
        return
      }
      const { data: userData, error: userError } = await supabase.auth.getUser(session.access_token)
      if (!active || currentVerification !== verification) return
      if (userError || userData.user?.id !== session.user.id) {
        setAuthorized(false)
        setChecking(false)
        setAuthError('Administrator access could not be verified. Check your connection and try again.')
        return
      }
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle()
      if (!active || currentVerification !== verification) return
      if (profileError) {
        setAuthorized(false)
        setChecking(false)
        setAuthError('Administrator access could not be verified. Check your connection and try again.')
        console.error('Failed to verify administrator role:', profileError)
        return
      }
      if (profile?.role !== 'administrator') {
        setAuthorized(false)
        setChecking(false)
        await navigate({ to: '/admin/login', replace: true })
      } else {
        setAuthorized(true)
        setChecking(false)
      }
    }

    const checkCurrentSession = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (!active) return
      if (error) {
        setAuthorized(false)
        setChecking(false)
        setAuthError('Administrator access could not be verified. Check your connection and try again.')
        console.error('Failed to read administrator session:', error)
        return
      }
      await verify(data.session)
    }

    void checkCurrentSession()
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        if (active) void verify(session)
      }, 0)
    })
    return () => {
      active = false
      authListener.subscription.unsubscribe()
    }
  }, [location.pathname, navigate])

  if (location.pathname === '/admin/login') return <Outlet />
  if (checking) {
    return <div className="grid min-h-dvh place-items-center" role="status" aria-label="Checking administrator access"><div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" /></div>
  }
  if (!authorized) return <div className="grid min-h-dvh place-items-center p-6"><div className="text-center">{authError && <p role="alert" className="mb-4 max-w-md text-sm text-rose-400">{authError}</p>}<Link to="/admin/login" className="btn btn-primary">Administrator sign in</Link></div></div>

  async function signOut() {
    const supabase = getSupabaseClient()
    if (supabase) await supabase.auth.signOut()
    await navigate({ to: '/' })
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="glass glass-strong m-3 hidden flex-col p-3 lg:sticky lg:top-3 lg:flex lg:h-[calc(100dvh-1.5rem)]">
        <div className="px-2 py-3"><Wordmark size="sm" to="/admin" /></div>
        <nav className="mt-4 space-y-1" aria-label="Administrator">
          {adminNav.map((item) => (
            <Link key={item.to} to={item.to} activeOptions={{ exact: item.to === '/admin' }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted data-[status=active]:bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] data-[status=active]:text-ink">
              <item.icon size={17} /> {item.label}
            </Link>
          ))}
          <Link to="/shop" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] hover:text-ink">
            <Eye size={17} /> Storefront Preview
          </Link>
        </nav>
        <button type="button" className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10" onClick={signOut}><LogOut size={17} /> Sign out</button>
      </aside>
      <div className="min-w-0 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex items-center justify-between lg:hidden">
          <Wordmark size="sm" to="/admin" />
          <div className="flex items-center gap-2"><Link to="/shop" className="btn btn-glass !min-h-10 !px-3 text-xs"><Eye size={15} /> Preview</Link><ThemeToggle /></div>
        </header>
        <main className="mx-auto max-w-7xl"><Outlet /></main>
      </div>
      <nav className="glass glass-strong fixed inset-x-3 bottom-3 z-50 grid grid-cols-6 rounded-[1.4rem] p-1 lg:hidden" aria-label="Administrator mobile">
        {adminNav.slice(0, 6).map((item) => (
          <Link key={item.to} to={item.to} activeOptions={{ exact: item.to === '/admin' }} className="flex flex-col items-center gap-1 rounded-xl py-2 text-[0.64rem] text-muted data-[status=active]:text-accent">
            <item.icon size={18} /> {item.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
