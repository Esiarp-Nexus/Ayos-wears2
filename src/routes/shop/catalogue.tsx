import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { ProductCard } from '@/components/ProductCard'
import type { Collection } from '@/data/fixtures'
import { formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'

type Sort = 'newest' | 'price-asc' | 'price-desc'
type CatalogueSearch = { q?: string; collection?: Collection; cat?: string; sort?: Sort; max?: number }

export const Route = createFileRoute('/shop/catalogue')({
  validateSearch: (s: Record<string, unknown>): CatalogueSearch => ({
    q: typeof s.q === 'string' && s.q ? s.q : undefined,
    collection: s.collection === 'men' || s.collection === 'women' ? s.collection : undefined,
    cat: typeof s.cat === 'string' && s.cat ? s.cat : undefined,
    sort: s.sort === 'price-asc' || s.sort === 'price-desc' || s.sort === 'newest' ? s.sort : undefined,
    max: Number(s.max) > 0 ? Number(s.max) : undefined,
  }),
  head: () => seo({ title: 'Catalogue', description: "Browse AYO'S WEARS men's and women's collections.", path: '/shop/catalogue', noindex: true }),
  component: Catalogue,
})

function Catalogue() {
  const { categories, products, catalogueLoading, catalogueError } = useStore()
  const priceCeiling = Math.max(20_000, Math.ceil(Math.max(0, ...products.map((product) => product.price)) / 10_000) * 10_000)
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/shop/catalogue' })
  const [showFilters, setShowFilters] = useState(false)
  const [q, setQ] = useState(search.q ?? '')
  const set = (patch: Partial<CatalogueSearch>) => navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })

  const activeCat = categories.find((c) => c.slug === search.cat)
  const collection = activeCat?.collection ?? search.collection
  const max = search.max ?? priceCeiling
  const sort = search.sort ?? 'newest'

  const results = useMemo(() => {
    const term = (search.q ?? '').toLowerCase()
    return products
      .filter((p) => {
        const c = categories.find((x) => x.id === p.categoryId)
        if (activeCat && p.categoryId !== activeCat.id) return false
        if (!activeCat && collection && c?.collection !== collection) return false
        if (p.price > max) return false
        if (term && !`${p.name} ${p.description} ${c?.name ?? ''}`.toLowerCase().includes(term)) return false
        return true
      })
      .sort((a, b) => (sort === 'price-asc' ? a.price - b.price : sort === 'price-desc' ? b.price - a.price : b.createdAt.localeCompare(a.createdAt)))
  }, [search.q, activeCat, collection, max, sort])

  const visibleCats = categories.filter((c) => !collection || c.collection === collection)
  const filtersActive = !!(search.q || search.collection || search.cat || search.max)

  if (catalogueLoading) return <div className="grid min-h-64 place-items-center" role="status" aria-label="Loading catalogue"><div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" /></div>
  if (catalogueError) return <div role="alert" className="glass mx-auto max-w-lg p-6 text-center text-sm text-rose-400">{catalogueError}</div>

  return (
    <div>
      <header className="animate-rise">
        <p className="eyebrow">The catalogue</p>
        <h1 className="display mt-2 text-5xl sm:text-6xl">{activeCat?.name ?? (collection === 'men' ? "Men's Collection" : collection === 'women' ? "Women's Collection" : 'All outfits')}</h1>
      </header>

      {/* Search + controls */}
      <div className="glass glass-strong sticky top-[5.25rem] z-30 mt-6 p-3 sm:p-4">
        <div className="flex gap-2">
          <form
            className="relative flex-1"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              set({ q: q.trim() || undefined })
            }}
          >
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                if (!e.target.value) set({ q: undefined })
              }}
              placeholder="Search agbada, senator, lace…"
              aria-label="Search products"
              className="field !rounded-full !pl-11"
            />
          </form>
          <select aria-label="Sort products" value={sort} onChange={(e) => set({ sort: e.target.value as Sort })} className="field !w-auto !rounded-full max-sm:hidden">
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
          <button className="icon-btn !h-12 !w-12 shrink-0" aria-label="Filters" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
            <SlidersHorizontal size={18} />
          </button>
        </div>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {([undefined, 'men', 'women'] as const).map((c) => (
            <button key={c ?? 'all'} className="chip" data-active={collection === c && !activeCat} onClick={() => set({ collection: c, cat: undefined })}>
              {c === 'men' ? "Men's" : c === 'women' ? "Women's" : 'All'}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" />
          {visibleCats.map((c) => (
            <button key={c.id} className="chip" data-active={activeCat?.id === c.id} onClick={() => set({ cat: activeCat?.id === c.id ? undefined : c.slug, collection: c.collection })}>
              {c.name}
            </button>
          ))}
        </div>

        {showFilters && (
          <div className="animate-fade mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
            <div>
              <label htmlFor="max" className="label">
                Maximum price · <span className="text-ink">{formatNaira(max)}</span>
              </label>
              <input
                id="max"
                type="range"
                min={20000}
                max={priceCeiling}
                step={5000}
                value={max}
                onChange={(e) => set({ max: Number(e.target.value) >= priceCeiling ? undefined : Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div className="sm:hidden">
              <label htmlFor="sort-m" className="label">
                Sort by
              </label>
              <select id="sort-m" value={sort} onChange={(e) => set({ sort: e.target.value as Sort })} className="field">
                <option value="newest">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between text-sm text-muted">
        <p>
          {results.length} {results.length === 1 ? 'outfit' : 'outfits'}
        </p>
        {filtersActive && (
          <button
            className="flex items-center gap-1 font-semibold text-accent"
            onClick={() => {
              setQ('')
              navigate({ search: {}, replace: true })
            }}
          >
            <X size={14} /> Clear filters
          </button>
        )}
      </div>

      {results.length ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {results.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="glass mt-4 px-6 py-16 text-center">
          <p className="display text-3xl">No outfits match</p>
          <p className="mt-2 text-sm text-muted">Try a different search or widen the price range.</p>
        </div>
      )}
    </div>
  )
}
