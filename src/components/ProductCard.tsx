import { Link } from '@tanstack/react-router'
import { Heart, Plus } from 'lucide-react'
import { getCategory, type Product } from '@/data/fixtures'
import { formatNaira } from '@/lib/format'
import { useStore } from '@/lib/store'
import { Photo } from './Photo'

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { wishlist, toggleWishlist, addToCart, notify } = useStore()
  const saved = wishlist.includes(product.id)
  const category = getCategory(product.categoryId)

  return (
    <article className="glass glass-hover group flex flex-col overflow-hidden !rounded-[1.75rem] p-2">
      <div className="relative overflow-hidden rounded-[1.4rem]">
        <Link to="/shop/product/$slug" params={{ slug: product.slug }} className="block aspect-[3/4]">
          {product.images[0] ? (
            <Photo
              src={product.images[0]}
              alt={`${product.name} — ${category?.name ?? 'outfit'} by AYO'S WEARS`}
              priority={priority}
              className="transition-transform duration-700 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="grid h-full place-items-center bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] p-4 text-center text-xs text-muted">
              Product photo not uploaded yet
            </div>
          )}
        </Link>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#071b35]/70 to-transparent" />
        <button
          type="button"
          onClick={() => {
            toggleWishlist(product.id)
            notify(saved ? 'Removed from wishlist' : 'Saved to wishlist')
          }}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="icon-btn absolute right-3 top-3 !h-10 !w-10"
        >
          <Heart size={17} className={saved ? 'fill-[#6fa8e8] text-[#6fa8e8]' : ''} />
        </button>
        {!product.available && (
          <span className="glass absolute left-3 top-3 !rounded-full px-3 py-1 text-[0.68rem] font-bold uppercase tracking-wider">Sold out</span>
        )}
        {product.available && product.newArrival && (
          <span className="glass absolute left-3 top-3 !rounded-full px-3 py-1 text-[0.68rem] font-bold uppercase tracking-wider">New</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 pb-3 pt-3">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted">{category?.name}</p>
        <Link to="/shop/product/$slug" params={{ slug: product.slug }} className="display text-xl leading-tight hover:text-accent sm:text-[1.4rem]">
          {product.name}
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="text-base font-bold">{formatNaira(product.price)}</span>
          <button
            type="button"
            disabled={!product.available}
            onClick={() => {
              addToCart(product.id, { size: product.sizes[0], style: product.styles[0] })
              notify(`${product.name} added to cart`)
            }}
            className="btn btn-primary !min-h-9 !px-3 text-xs"
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus size={14} /> Cart
          </button>
        </div>
      </div>
    </article>
  )
}
