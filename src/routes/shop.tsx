import { Link, Outlet, createFileRoute, useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Bell, Heart, House, LayoutGrid, LogOut, Megaphone, Menu, Package, ShoppingBag, User, Settings, Crown, Users, X, Mic } from 'lucide-react'
import { ThemeToggle, Wordmark } from '@/components/Brand'
import { formatDate } from '@/lib/format'
import { useStore } from '@/lib/store'

export const Route = createFileRoute('/shop')({
  component: ShopLayout,
})

const nav = [
  { to: '/shop', label: 'Home', icon: House, exact: true },
  { to: '/shop/catalogue', label: 'Catalogue', icon: LayoutGrid },
  { to: '/shop/orders', label: 'My Orders', icon: Package },
  { to: '/shop/wishlist', label: 'Wishlist', icon: Heart },
] as const

function ShopLayout() {
  const { customer, isAdministrator, hydrated, cartCount, announcements, unreadCount, signOut } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [voiceDocked, setVoiceDocked] = useState(false)

  useEffect(() => {
    const handleVoiceMenu = (event: Event) => {
      const detail = (event as CustomEvent<{ open?: boolean }>).detail
      setMenuOpen(detail?.open ?? true)
    }
    window.addEventListener('ayo:menu', handleVoiceMenu)
    return () => window.removeEventListener('ayo:menu', handleVoiceMenu)
  }, [])
  useEffect(() => {
    const handleDocked = (event: Event) => setVoiceDocked(Boolean((event as CustomEvent<{ docked?: boolean }>).detail?.docked))
    window.addEventListener('ayo:voice-docked', handleDocked)
    return () => window.removeEventListener('ayo:voice-docked', handleDocked)
  }, [])
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const handleVoiceMenu = (event: Event) => {
      const detail = (event as CustomEvent<{ open: boolean }>).detail
      if (typeof detail?.open === 'boolean') setMenuOpen(detail.open)
    }
    window.addEventListener('ayo:voice-menu', handleVoiceMenu)
    return () => window.removeEventListener('ayo:voice-menu', handleVoiceMenu)
  }, [])
  const publicProductPath = location.pathname.startsWith('/shop/product/')
  const previewablePath = location.pathname === '/shop'
    || location.pathname === '/shop/catalogue'
    || location.pathname === '/shop/cart'
    || location.pathname === '/shop/billing'
    || publicProductPath

  useEffect(() => {
    if (!hydrated) return
    if (isAdministrator && !previewablePath) {
      void navigate({ to: '/shop', replace: true })
      return
    }
    if (!customer && !isAdministrator && !publicProductPath) void navigate({ to: '/login', replace: true })
  }, [hydrated, customer, isAdministrator, previewablePath, publicProductPath, navigate])

  return (
    <div className="min-h-dvh pb-28 sm:pb-12">
      {isAdministrator && <div className="flex items-center justify-center border-b border-line bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] px-4 py-2 text-xs"><span>Storefront Preview · Preview-only mode</span></div>}
      <div className="border-b border-line bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] px-4 py-2 text-center text-xs font-medium">
        <Megaphone size={13} className="mr-1.5 inline -translate-y-px text-accent" />
        {announcements[0]?.text || 'Discover the latest AYO’S WEARS collection.'}
      </div>

      <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
        <div className="glass glass-strong mx-auto flex max-w-7xl items-center gap-3 !rounded-full py-2 pl-5 pr-2">
          <Wordmark size="sm" to="/shop" />
          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
            {nav.filter((n) => !isAdministrator || n.to === '/shop' || n.to === '/shop/catalogue').map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: 'exact' in n }}
                className="rounded-full px-4 py-2 text-sm font-semibold text-muted transition hover:text-ink data-[status=active]:bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] data-[status=active]:text-ink"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            {!isAdministrator && <Link to="/shop/wishlist" className="icon-btn" aria-label="Wishlist"><Heart size={18} /></Link>}
            {!isAdministrator && <Link to="/shop/cart" className="icon-btn" aria-label={`Shopping cart, ${cartCount} items`}><ShoppingBag size={18} />{cartCount > 0 && <CountBubble n={cartCount} />}</Link>}
            <ThemeToggle />
            {!isAdministrator && voiceDocked && <button type="button" className="icon-btn" aria-label="Toggle voice assistant" onClick={() => window.dispatchEvent(new CustomEvent('ayo:voice-toggle'))}><Mic size={19}/></button>}
            {!isAdministrator && <button type="button" className="icon-btn" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Menu size={19} /></button>}
            {!isAdministrator && <div className="hidden"><NotificationsMenu /><ProfileMenu /></div>}
          </div>
        </div>
      </header>

      {menuOpen && !isAdministrator && <><button type="button" aria-label="Close menu" className="fixed inset-0 z-[55] bg-black/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} /><aside className="glass glass-strong animate-pop fixed right-3 top-20 z-[60] max-h-[calc(100dvh-6rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto rounded-3xl p-4 shadow-2xl"><div className="flex items-center justify-between px-2 py-2"><div><p className="text-sm font-bold">{customer?.name}</p><p className="text-xs text-muted">{customer?.email}</p></div><button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={18}/></button></div><div className="my-2 border-t border-line"/><p className="eyebrow px-2 pt-2">My account</p>{[{to:'/shop/profile',label:'Personal account',icon:User},{to:'/shop/orders',label:'My orders',icon:Package},{to:'/shop/wishlist',label:'My wishlist',icon:Heart},{to:'/shop/cart',label:'Shopping cart',icon:ShoppingBag},{to:'/shop/settings',label:'Settings',icon:Settings}].map(item => <Link key={item.to} to={item.to as '/shop/profile' | '/shop/orders' | '/shop/wishlist' | '/shop/cart' | '/shop/settings' | '/shop/founder' | '/shop/team'} onClick={()=>setMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]"><item.icon size={17}/>{item.label}</Link>)}<div className="my-2 border-t border-line"/><p className="eyebrow px-2 pt-2">Discover the house</p>{[{to:'/shop/founder',label:'Meet the founder',icon:Crown},{to:'/shop/team',label:'Our team',icon:Users}].map(item => <Link key={item.to} to={item.to} onClick={()=>setMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]"><item.icon size={17}/>{item.label}</Link>)}<Link to="/shop/notifications" onClick={()=>setMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm"><Bell size={17}/>Notifications{unreadCount > 0 ? <CountBubble n={unreadCount}/> : null}</Link><button type="button" onClick={async()=>{setMenuOpen(false);await signOut();await navigate({to:'/'})}} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-400"><LogOut size={17}/>Sign out</button></aside></>}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8">{customer || isAdministrator && previewablePath || publicProductPath ? <Outlet /> : <PageLoader />}</main>

      {/* Mobile tab bar */}
      <nav className="fixed inset-x-3 bottom-3 z-50 sm:hidden" aria-label="Mobile">
        <div className="glass glass-strong grid grid-cols-5 !rounded-[1.6rem] px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
          {[
            { to: '/shop', label: 'Home', icon: House, exact: true },
            { to: '/shop/catalogue', label: 'Shop', icon: LayoutGrid },
            { to: '/shop/cart', label: 'Cart', icon: ShoppingBag, badge: cartCount },
            { to: '/shop/orders', label: 'Orders', icon: Package },
            { to: '/shop/profile', label: 'Profile', icon: User },
          ].filter((t) => !isAdministrator || t.to === '/shop' || t.to === '/shop/catalogue').map((t) => (
            <Link
              key={t.to}
              to={t.to}
              activeOptions={{ exact: !!t.exact }}
              className="relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.66rem] font-semibold text-muted data-[status=active]:text-accent"
            >
              <t.icon size={20} />
              {t.label}
              {!!t.badge && <CountBubble n={t.badge} className="right-[22%] top-0" />}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}

function CountBubble({ n, className = '-right-1 -top-1' }: { n: number; className?: string }) {
  return (
    <span className={`absolute grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.65rem] font-bold text-accent-ink ${className}`}>
      {n > 9 ? '9+' : n}
    </span>
  )
}

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', h)
    document.addEventListener('keydown', k)
    return () => {
      document.removeEventListener('mousedown', h)
      document.removeEventListener('keydown', k)
    }
  }, [open, close])
  return ref
}

function NotificationsMenu() {
  const [open, setOpen] = useState(false)
  const { notifications, unreadCount, markAllRead } = useStore()
  const ref = useOutside(open, () => setOpen(false))
  return (
    <div className="relative" ref={ref}>
      <button className="icon-btn" aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bell size={18} />
        {unreadCount > 0 && <CountBubble n={unreadCount} />}
      </button>
      {open && (
        <div className="glass glass-strong animate-pop absolute right-0 top-12 w-[22rem] p-2 max-sm:fixed max-sm:inset-x-3 max-sm:top-[5.5rem] max-sm:w-auto">
          <div className="flex items-center justify-between px-3 py-2">
            <p className="font-bold">Notifications</p>
            {unreadCount > 0 && (
              <button className="text-xs font-semibold text-accent" onClick={markAllRead}>
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-auto">
            {notifications.map((n) => (
              <li key={n.id} className="flex gap-3 rounded-2xl px-3 py-3 hover:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-accent'}`} />
                <div>
                  <p className="text-sm font-semibold">{n.title}</p>
                  <p className="text-xs text-muted">{n.body}</p>
                  <p className="mt-1 text-[0.68rem] text-muted">{formatDate(n.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/shop/notifications" onClick={() => setOpen(false)} className="btn btn-glass mt-1 w-full !min-h-10 text-xs">
            View all
          </Link>
        </div>
      )}
    </div>
  )
}

function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const { customer, signOut } = useStore()
  const navigate = useNavigate()
  const ref = useOutside(open, () => setOpen(false))
  const initials = (customer?.name ?? 'A').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  return (
    <div className="relative hidden sm:block" ref={ref}>
      <button className="btn-primary grid h-10 w-10 place-items-center rounded-full text-sm font-bold" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {initials}
      </button>
      {open && (
        <div className="glass glass-strong animate-pop absolute right-0 top-12 w-60 p-2">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold">{customer?.name}</p>
            <p className="truncate text-xs text-muted">{customer?.email}</p>
          </div>
          <div className="hairline my-1" />
          <Link to="/shop/profile" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]">
            <User size={16} /> Profile & settings
          </Link>
          <Link to="/shop/orders" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]">
            <Package size={16} /> My orders
          </Link>
          <button
            onClick={async () => {
              await signOut()
              await navigate({ to: '/' })
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" />
    </div>
  )
}
