import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, ShieldCheck, ShoppingBag } from 'lucide-react'
import { ThemeToggle } from '@/components/Brand'
import { img, srcSet } from '@/lib/format'
import { SITE_URL, seo } from '@/lib/seo'

export const Route = createFileRoute('/')({
  head: () => {
    const base = seo({
      title: "AYO'S WEARS",
      description:
        "AYO'S WEARS — premium Nigerian fashion. Bespoke agbada, senator outfits, native shirts and women's traditional designs, tailored to your measurements.",
      path: '/',
    })
    return {
      ...base,
      scripts: [
        {
          type: 'application/ld+json',
          children: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ClothingStore',
            name: "AYO'S WEARS",
            url: SITE_URL,
            image: `${SITE_URL}/img/hero.png`,
            description: 'Premium bespoke Nigerian fashion for men and women.',
            currenciesAccepted: 'NGN',
          }),
        },
      ],
    }
  },
  component: Entry,
})

function Entry() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      {/* Brand photograph */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <img
          src={img('/img/hero.png', { w: 1600, q: 80 })}
          srcSet={srcSet('/img/hero.png', [800, 1200, 1600, 2000], { q: 80 })}
          sizes="100vw"
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover object-[76%_center] opacity-90 dark:opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-[color-mix(in_srgb,var(--bg)_55%,transparent)] to-[color-mix(in_srgb,var(--bg)_35%,transparent)] md:bg-gradient-to-r md:from-[var(--bg)] md:via-[color-mix(in_srgb,var(--bg)_70%,transparent)] md:to-transparent" />
      </div>

      <header className="flex items-center justify-between px-5 pt-5 sm:px-10 sm:pt-8">
        <span className="eyebrow">Est. Lagos · Bespoke</span>
        <ThemeToggle />
      </header>

      <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-10 pt-24 sm:px-10 md:justify-center md:pb-16">
        <div className="max-w-2xl">
          <p className="eyebrow animate-rise">Premium Nigerian Fashion House</p>
          <h1 className="wordmark animate-rise delay-1 mt-4 text-[3.4rem] leading-[0.95] sm:text-8xl md:text-[7.5rem]">
            AYO&rsquo;S
            <br />
            <span className="bg-gradient-to-r from-[var(--accent)] to-[#c7d3e0] bg-clip-text text-transparent">WEARS</span>
          </h1>
          <p className="animate-rise delay-2 mt-5 max-w-md text-base text-muted sm:text-lg">
            Agbada, senator and traditional couture — hand-finished in midnight navy and tailored to your exact measurements.
          </p>

          <div className="animate-rise delay-3 mt-9 grid gap-3 sm:max-w-xl sm:grid-cols-2">
            <EntryOption
              to="/login"
              icon={<ShoppingBag size={20} />}
              title="Login as Customer"
              body="Shop collections, checkout and track your orders."
              primary
            />
            <EntryOption
              to="/admin/login"
              icon={<ShieldCheck size={20} />}
              title="Login as Administrator"
              body="Manage products, orders and the storefront."
            />
          </div>
        </div>
      </section>

      <footer className="px-5 pb-6 text-xs text-muted sm:px-10">© {new Date().getFullYear()} AYO&rsquo;S WEARS. All rights reserved.</footer>
    </main>
  )
}

function EntryOption({
  to,
  icon,
  title,
  body,
  primary = false,
}: {
  to: '/login' | '/admin/login'
  icon: React.ReactNode
  title: string
  body: string
  primary?: boolean
}) {
  return (
    <Link to={to} className={`glass glass-hover group flex items-center gap-4 p-4 sm:flex-col sm:items-start sm:p-5 ${primary ? 'glass-strong' : ''}`}>
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${primary ? 'btn-primary' : 'icon-btn !rounded-2xl'}`}>{icon}</span>
      <span className="flex-1">
        <span className="flex items-center gap-2 text-[0.95rem] font-bold uppercase tracking-[0.08em]">
          {title}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </span>
        <span className="mt-1 block text-sm text-muted">{body}</span>
      </span>
    </Link>
  )
}
