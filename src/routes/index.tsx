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
      {/* Full-bleed fashion imagery behind the login choices */}
      <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <img
          src={img('/img/hero.png', { w: 1800, q: 84 })}
          srcSet={srcSet('/img/hero.png', [800, 1200, 1600, 2000], { q: 84 })}
          sizes="100vw"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[72%_center] opacity-95"
        />
        <div className="absolute inset-y-0 right-0 hidden w-[48%] grid-cols-2 gap-2 p-5 opacity-45 lg:grid">
          <img src={img('/img/agbada-white.png', { w: 700, q: 78 })} alt="" className="h-full w-full rounded-3xl object-cover" />
          <div className="grid min-h-0 grid-rows-2 gap-2">
            <img src={img('/img/senator-navy.png', { w: 600, q: 78 })} alt="" className="h-full min-h-0 w-full rounded-3xl object-cover" />
            <img src={img('/img/women-agbada.png', { w: 600, q: 78 })} alt="" className="h-full min-h-0 w-full rounded-3xl object-cover" />
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-[color-mix(in_srgb,var(--bg)_65%,transparent)] to-[color-mix(in_srgb,var(--bg)_45%,transparent)] md:bg-gradient-to-r md:from-[var(--bg)] md:via-[color-mix(in_srgb,var(--bg)_82%,transparent)] md:to-[color-mix(in_srgb,var(--bg)_18%,transparent)]" />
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

      <section aria-label="AYO'S WEARS collections" className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-12 sm:px-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Made to be remembered</p>
            <h2 className="mt-2 font-serif text-3xl text-[var(--text)] sm:text-4xl">The art of getting dressed.</h2>
            <p className="mt-2 max-w-xl text-sm text-muted">Explore a glimpse of our traditional and contemporary Nigerian styles.</p>
          </div>
          <span className="hidden text-xs uppercase tracking-[0.2em] text-muted sm:block">AYO'S WEARS · COLLECTION</span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <Link to="/login" className="group relative col-span-2 min-h-56 overflow-hidden rounded-3xl border border-white/15 sm:row-span-2 sm:min-h-[27rem]">
            <img src={img('/img/traditional-men.png', { w: 1000, q: 82 })} srcSet={srcSet('/img/traditional-men.png', [480, 760, 1000], { q: 82 })} sizes="(min-width: 640px) 50vw, 100vw" alt="Traditional Nigerian menswear collection" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <span className="absolute bottom-5 left-5 text-left text-white"><span className="block text-xs uppercase tracking-[0.2em] text-white/75">The signature edit</span><span className="mt-1 block font-serif text-2xl sm:text-3xl">Traditional classics</span></span>
          </Link>

          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src={img('/img/agbada-white.png', { w: 650, q: 82 })} srcSet={srcSet('/img/agbada-white.png', [360, 520, 650], { q: 82 })} sizes="(min-width: 640px) 25vw, 50vw" alt="White bespoke agbada outfit" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Bespoke agbada</span>
          </Link>

          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src={img('/img/women-agbada.png', { w: 650, q: 82 })} srcSet={srcSet('/img/women-agbada.png', [360, 520, 650], { q: 82 })} sizes="(min-width: 640px) 25vw, 50vw" alt="Women's agbada fashion" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Women's elegance</span>
          </Link>

          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src={img('/img/senator-navy.png', { w: 650, q: 82 })} srcSet={srcSet('/img/senator-navy.png', [360, 520, 650], { q: 82 })} sizes="(min-width: 640px) 25vw, 50vw" alt="Midnight navy senator outfit" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Modern senator</span>
          </Link>

          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src={img('/img/women-ankara.png', { w: 650, q: 82 })} srcSet={srcSet('/img/women-ankara.png', [360, 520, 650], { q: 82 })} sizes="(min-width: 640px) 25vw, 50vw" alt="Women's Ankara fashion" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Prints with character</span>
          </Link>
        </div>
      </section>

      <section aria-label="AYO'S WEARS collections" className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-12 sm:px-10">
        <div className="mb-5">
          <p className="eyebrow">Made to be remembered</p>
          <h2 className="mt-2 font-serif text-3xl text-[var(--text)] sm:text-4xl">The art of getting dressed.</h2>
          <p className="mt-2 max-w-xl text-sm text-muted">Explore a glimpse of our traditional and contemporary Nigerian styles.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <Link to="/login" className="group relative col-span-2 min-h-56 overflow-hidden rounded-3xl border border-white/15 sm:row-span-2 sm:min-h-[27rem]">
            <img src="/img/traditional-men.png" alt="Traditional Nigerian menswear collection" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <span className="absolute bottom-5 left-5 font-serif text-2xl text-white sm:text-3xl">Traditional classics</span>
          </Link>
          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src="/img/agbada-white.png" alt="White bespoke agbada outfit" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Bespoke agbada</span>
          </Link>
          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src="/img/women-agbada.png" alt="Women's agbada fashion" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Women's elegance</span>
          </Link>
          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src="/img/senator-navy.png" alt="Midnight navy senator outfit" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Modern senator</span>
          </Link>
          <Link to="/login" className="group relative min-h-44 overflow-hidden rounded-3xl border border-white/15 sm:min-h-52">
            <img src="/img/women-ankara.png" alt="Women's Ankara fashion" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-4 left-4 font-serif text-xl text-white">Prints with character</span>
          </Link>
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
