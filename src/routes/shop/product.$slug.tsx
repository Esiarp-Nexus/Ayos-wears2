import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Link2, Minus, Plus, ShoppingBag } from 'lucide-react'
import { Photo } from '@/components/Photo'
import { getProductBySlug, type Product } from '@/data/fixtures'
import { formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'
import { isSupabaseConfigured } from '@/lib/supabase'

export const Route = createFileRoute('/shop/product/$slug')({
  head: ({ params }) => {
    const product = getProductBySlug(params.slug)
    return seo({
      title: product?.name ?? 'Product not found',
      description: product?.description ?? "Explore bespoke Nigerian fashion from AYO'S WEARS.",
      path: `/shop/product/${params.slug}`,
      image: product?.images[0],
      noindex: true,
    })
  },
  component: ProductPage,
})

function ProductPage() {
  const { slug } = Route.useParams()
  const { products, categories, catalogueLoading, catalogueError } = useStore()
  const product = products.find((candidate) => candidate.slug === slug) || (!isSupabaseConfigured && !catalogueLoading && !catalogueError ? getProductBySlug(slug) : undefined)

  if (catalogueLoading) {
    return <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading product"><div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" /></div>
  }
  if (catalogueError) return <div role="alert" className="glass mx-auto max-w-lg p-6 text-center text-sm text-rose-400">{catalogueError}</div>

  if (!product) {
    return (
      <div className="glass mx-auto max-w-2xl px-6 py-16 text-center">
        <p className="eyebrow">A little hard to find</p>
        <h1 className="display mt-2 text-4xl">This design is unavailable</h1>
        <p className="mt-3 text-sm text-muted">It may have been removed from the current collection.</p>
        <Link to="/shop/catalogue" className="btn btn-primary mt-6">
          <ArrowLeft size={16} /> Back to catalogue
        </Link>
      </div>
    )
  }

  return <ProductDetail key={product.id} product={product} category={categories.find((category) => category.id === product.categoryId)} />
}

function ProductDetail({ product, category }: { product: Product; category?: { name: string } }) {
  const { customer, wishlist, toggleWishlist, addToCart, notify } = useStore()
  const navigate = useNavigate()
  const [imageIndex, setImageIndex] = useState(0)
  const [size, setSize] = useState(product.sizes[0] ?? '')
  const [style, setStyle] = useState(product.styles[0] ?? '')
  const [quantity, setQuantity] = useState(1)
  const saved = wishlist.includes(product.id)
  const images = product.images

  function changeImage(direction: -1 | 1) {
    setImageIndex((current) => (current + direction + images.length) % images.length)
  }

  async function shareProduct() {
    const url = `${window.location.origin}/shop/product/${product.slug}`
    const shareData = { title: product.name, text: `View ${product.name} at AYO'S WEARS`, url }
    try {
      if (navigator.share) await navigator.share(shareData)
      else {
        await navigator.clipboard.writeText(url)
        notify('Product link copied')
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      try { await navigator.clipboard.writeText(url); notify('Product link copied') }
      catch { notify('Unable to share this link on this device', 'error') }
    }
  }

  function handleAddToCart() {
    if (!customer) {
      void navigate({ to: '/login' })
      return
    }
    addToCart(product.id, {
      ...(size ? { size } : {}),
      ...(style ? { style } : {}),
      quantity,
    })
    notify(`${product.name} added to cart`)
  }

  return (
    <div className="animate-rise pb-8">
      <Link to="/shop/catalogue" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-ink">
        <ArrowLeft size={16} /> Catalogue
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:items-start lg:gap-12">
        <section aria-label="Product images" className="min-w-0">
          <div className="glass relative overflow-hidden !rounded-[1.75rem] p-2 sm:p-3">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">
              {images.length > 0 ? (
                <Photo
                  key={images[imageIndex]}
                  src={images[imageIndex]}
                  alt={`${product.name}, view ${imageIndex + 1}`}
                  widths={[640, 960, 1280]}
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  ratio={4 / 5}
                  position="top"
                  priority
                  className="animate-fade"
                />
              ) : (
                <div className="grid h-full place-items-center p-8 text-center text-sm text-muted">
                  Product photograph not uploaded yet.
                </div>
              )}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => changeImage(-1)}
                    className="icon-btn absolute left-3 top-1/2 -translate-y-1/2 !h-11 !w-11 bg-[color-mix(in_srgb,var(--bg)_65%,transparent)]"
                    aria-label="Previous product image"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => changeImage(1)}
                    className="icon-btn absolute right-3 top-1/2 -translate-y-1/2 !h-11 !w-11 bg-[color-mix(in_srgb,var(--bg)_65%,transparent)]"
                    aria-label="Next product image"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
              {images.length > 0 && (
                <span className="glass absolute bottom-4 left-4 !rounded-full px-3 py-1.5 text-xs font-semibold">
                  {imageIndex + 1} / {images.length}
                </span>
              )}
            </div>
          </div>

          {images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1" aria-label="Choose product image">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={imageIndex === index}
                  className={`glass h-24 w-20 shrink-0 overflow-hidden !rounded-xl p-1 transition sm:h-28 sm:w-24 ${imageIndex === index ? '!border-[var(--accent)]' : 'opacity-65 hover:opacity-100'}`}
                >
                  <Photo src={image} alt="" widths={[192, 256]} sizes="96px" ratio={4 / 5} position="top" className="rounded-lg" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:sticky lg:top-28">
          <p className="eyebrow">{category?.name ?? 'AYO’S WEARS collection'}</p>
          <h1 className="display mt-2 text-4xl leading-tight sm:text-5xl">{product.name}</h1>
          <p className="mt-4 text-2xl font-bold">{formatNaira(product.price)}</p>

          <p className={`mt-4 flex items-center gap-2 text-sm font-semibold ${product.available ? 'text-emerald-500' : 'text-rose-400'}`}>
            <span className={`h-2 w-2 rounded-full ${product.available ? 'bg-emerald-500' : 'bg-rose-400'}`} />
            {product.available ? 'Available to order' : 'Currently unavailable'}
          </p>
          <p className="mt-5 text-sm leading-7 text-muted">{product.description}</p>

          {product.sizes.length > 0 && (
            <fieldset className="mt-7">
              <legend className="label">Size <span className="font-normal text-muted">· {size || 'Choose a size'}</span></legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSize(option)}
                    aria-pressed={size === option}
                    className="chip min-w-11 justify-center"
                    data-active={size === option}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {product.styles.length > 0 && (
            <fieldset className="mt-6">
              <legend className="label">Style <span className="font-normal text-muted">· {style || 'Choose a style'}</span></legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.styles.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStyle(option)}
                    aria-pressed={style === option}
                    className="chip"
                    data-active={style === option}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-7 flex flex-wrap items-end gap-3">
            <div>
              <label className="label" htmlFor="product-quantity">Quantity</label>
              <div className="field !mt-1 flex !h-12 !w-36 items-center justify-between !rounded-full !px-1">
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="icon-btn !h-9 !w-9"
                >
                  <Minus size={15} />
                </button>
                <input
                  id="product-quantity"
                  type="number"
                  min={1}
                  max={20}
                  value={quantity}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    if (Number.isFinite(next)) setQuantity(Math.min(20, Math.max(1, next)))
                  }}
                  className="w-10 bg-transparent text-center text-sm font-bold outline-none"
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.min(20, current + 1))}
                  disabled={quantity >= 20}
                  aria-label="Increase quantity"
                  className="icon-btn !h-9 !w-9"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <button type="button" onClick={handleAddToCart} disabled={!product.available} className="btn btn-primary w-full">
              <ShoppingBag size={18} /> Add to cart
            </button>
            <button
              type="button"
              onClick={() => {
                if (!customer) { void navigate({ to: '/login' }); return }
                toggleWishlist(product.id)
                notify(saved ? 'Removed from wishlist' : 'Saved to wishlist')
              }}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
              className="btn btn-glass sm:!w-14 sm:!px-0"
            >
              <Heart size={18} className={saved ? 'fill-[var(--accent)] text-accent' : ''} />
              <span className="sm:sr-only">{saved ? 'Saved' : 'Wishlist'}</span>
            </button>
            <button type="button" onClick={() => void shareProduct()} className="btn btn-glass sm:!w-14 sm:!px-0" aria-label="Share product link">
              <Link2 size={18} /><span className="sm:sr-only">Share</span>
            </button>
          </div>

          {product.details.length > 0 && (
            <div className="glass mt-8 p-5 sm:p-6">
              <h2 className="text-sm font-bold">Details</h2>
              <ul className="mt-3 space-y-2">
                {product.details.map((detail) => (
                  <li key={detail} className="flex gap-2 text-sm leading-6 text-muted">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}