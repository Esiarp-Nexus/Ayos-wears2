import { useMemo } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Bell, Package, ShoppingBag, Sparkles } from 'lucide-react'
import { Photo } from '@/components/Photo'
import { ProductCard } from '@/components/ProductCard'
import { formatDate, formatNaira, img, srcSet } from '@/lib/format'
import { useStore } from '@/lib/store'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/shop/')({
  head: () => seo({ title: 'Your Boutique', description: "Your personal AYO'S WEARS boutique.", path: '/shop', noindex: true }),
  component: ShopHome,
})

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function ShopHome() {
  const { customer, cartCount, total, unreadCount, wishlist, notifications, products, categories, announcements, storeSettings, catalogueLoading, catalogueError } = useStore()
  const { newArrivals, popular, savedCats, recommended, recent } = useMemo(() => {
    const arrivals = products.filter((p) => p.newArrival)
    const popularProducts = products.filter((p) => p.popular).slice(0, 4)
    const savedCategories = new Set(products.filter((p) => wishlist.includes(p.id)).map((p) => p.categoryId))
    const recommendations = (savedCategories.size
      ? products.filter((p) => savedCategories.has(p.categoryId) && !wishlist.includes(p.id))
      : products.filter((p) => p.featured)).slice(0, 4)
    const recentProducts = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4)
    return { newArrivals: arrivals, popular: popularProducts, savedCats: savedCategories, recommended: recommendations, recent: recentProducts }
  }, [products, wishlist])
  if (catalogueLoading) return <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading boutique"><div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" /></div>
  if (catalogueError) return <div className="glass mx-auto max-w-lg p-6 text-center text-sm text-rose-400">{catalogueError}</div>
  const first = customer?.name.split(' ')[0] ?? ''
  const banner = storeSettings.banner

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Welcome */}
      <section className="animate-rise flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">{greeting()}</p>
          <h1 className="display mt-2 text-5xl sm:text-6xl">
            {customer ? <>Welcome, <span className="italic text-accent">{first}</span>.</> : <>Welcome to <span className="italic text-accent">AYO&rsquo;S WEARS.</span></>}
          </h1>
          <p className="mt-2 max-w-md text-muted">Your private fitting room is ready — new pieces arrived this week.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <QuickTile to="/shop/cart" icon={<ShoppingBag size={18} />} label="Cart" value={cartCount ? `${cartCount} · ${formatNaira(total)}` : 'Empty'} />
          <QuickTile to="/shop/orders" icon={<Package size={18} />} label="Orders" value="Track" />
          <QuickTile to="/shop/notifications" icon={<Bell size={18} />} label="Alerts" value={unreadCount ? `${unreadCount} new` : 'All read'} />
        </div>
      </section>

      {/* Promotional banner */}
      <section className="glass animate-rise delay-1 relative overflow-hidden !rounded-[2rem]">
        <div className="absolute inset-0">
          <img
            src={img(banner.image, { w: 1400, q: 80 })}
            srcSet={srcSet(banner.image, [700, 1000, 1400, 1800], { q: 80 })}
            sizes="(min-width: 1280px) 1240px, 100vw"
            alt="Couple in coordinated navy agbada and iro and buba from the AYO'S WEARS Owambe Edit"
            fetchPriority="high"
            className="h-full w-full object-cover object-[72%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071b35] via-[#071b35]/40 to-transparent md:bg-gradient-to-r md:from-[#071b35]/95 md:via-[#071b35]/50" />
        </div>
        <div className="relative flex min-h-[26rem] flex-col justify-end p-6 text-[#f5f8fc] sm:min-h-[30rem] sm:p-10 md:max-w-xl md:justify-center md:p-14">
          <p className="eyebrow !text-[#6fa8e8]">{banner.eyebrow}</p>
          <h2 className="display mt-3 text-5xl sm:text-6xl">{banner.headline}</h2>
          <p className="mt-4 max-w-md text-sm text-[#c7d3e0] sm:text-base">{banner.description}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/shop/catalogue" className="btn btn-primary">
              {banner.cta} <ArrowRight size={16} />
            </Link>
            <Link to="/shop/catalogue" search={{ collection: 'women' }} className="btn btn-glass !text-[#f5f8fc]">
              Women&rsquo;s collection
            </Link>
          </div>
        </div>
      </section>

      {/* Featured collections */}
      <section style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 620px' }}>
        <SectionHead eyebrow="Featured collections" title="Shop by category" />
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
          {categories.map((c) => (
            <Link
              key={c.id}
              to="/shop/catalogue"
              search={{ cat: c.slug }}
              className="glass glass-hover group relative aspect-[3/4] w-[44vw] shrink-0 snap-start overflow-hidden !rounded-[1.6rem] sm:w-auto"
            >
              <Photo src={c.image} alt={`${c.name} collection`} sizes="(min-width: 640px) 25vw, 44vw" widths={[300, 480]} position="top" className="transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071b35]/90 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-[#f5f8fc]">
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-[#6fa8e8]">{c.collection === 'men' ? "Men's" : "Women's"}</p>
                <p className="display text-2xl leading-tight">{c.name}</p>
                <p className="mt-1 hidden text-xs text-[#c7d3e0] sm:block">{c.blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 520px' }}>
        <SectionHead eyebrow="Just landed" title="New arrivals" link />
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:gap-4">
          {newArrivals.map((p) => (
            <div key={p.id} className="w-[62vw] shrink-0 snap-start sm:w-64">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </section>

      {/* Announcements */}
      <section className="grid gap-3 md:grid-cols-2" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 220px' }}>
        {announcements.map((a) => (
          <div key={a.id} className="glass flex items-start gap-4 p-5">
            <span className="icon-btn shrink-0">
              <Sparkles size={18} className="text-accent" />
            </span>
            <p className="text-sm leading-relaxed">{a.text}</p>
          </div>
        ))}
      </section>

      {/* Popular */}
      <section style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 600px' }}>
        <SectionHead eyebrow="Most loved" title="Popular outfits" link />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {popular.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Recommended + recently added + notifications */}
      <section className="grid gap-6 lg:grid-cols-[1.6fr_1fr]" style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 650px' }}>
        <div>
          <SectionHead eyebrow={savedCats.size ? 'Based on your wishlist' : 'Curated for you'} title="Recommended designs" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {recommended.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="glass p-5 sm:p-6">
            <p className="eyebrow">Recently added</p>
            <ul className="mt-4 space-y-3">
              {recent.map((p) => (
                <li key={p.id}>
                  <Link to="/shop/product/$slug" params={{ slug: p.slug }} className="group flex items-center gap-3">
                    <span className="h-16 w-14 shrink-0 overflow-hidden rounded-xl">
                      <Photo src={p.images[0]} alt={p.name} widths={[112]} sizes="56px" position="top" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold group-hover:text-accent">{p.name}</span>
                      <span className="text-xs text-muted">Added {formatDate(p.createdAt)}</span>
                    </span>
                    <span className="text-sm font-bold">{formatNaira(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="glass p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Notifications</p>
              <Link to="/shop/notifications" className="text-xs font-semibold text-accent">
                See all
              </Link>
            </div>
            <ul className="mt-4 space-y-3">
              {notifications.slice(0, 3).map((n) => (
                <li key={n.id} className="flex gap-3">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-line' : 'bg-accent'}`} />
                  <div>
                    <p className="text-sm font-semibold">{n.title}</p>
                    <p className="text-xs text-muted">{n.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}

function QuickTile({ to, icon, label, value }: { to: '/shop/cart' | '/shop/orders' | '/shop/notifications'; icon: React.ReactNode; label: string; value: string }) {
  return (
    <Link to={to} className="glass glass-hover flex min-w-0 flex-col gap-2 p-3 sm:w-40 sm:p-4">
      <span className="text-accent">{icon}</span>
      <span className="text-[0.68rem] font-bold uppercase tracking-wider text-muted">{label}</span>
      <span className="truncate text-sm font-semibold">{value}</span>
    </Link>
  )
}

export function SectionHead({ eyebrow, title, link = false }: { eyebrow: string; title: string; link?: boolean }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display mt-1 text-3xl sm:text-4xl">{title}</h2>
      </div>
      {link && (
        <Link to="/shop/catalogue" className="flex shrink-0 items-center gap-1 text-sm font-semibold text-accent">
          View all <ArrowRight size={15} />
        </Link>
      )}
    </div>
  )
}
