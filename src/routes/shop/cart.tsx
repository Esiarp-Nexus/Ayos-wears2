import { Link, createFileRoute } from '@tanstack/react-router'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/Empty'
import { Photo } from '@/components/Photo'
import { formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'

export const Route = createFileRoute('/shop/cart')({
  head: () => seo({ title: 'Your Cart', description: 'Review your AYO’S WEARS cart.', path: '/shop/cart', noindex: true }),
  component: CartPage,
})

function CartPage() {
  const { cartLines, cartCount, subtotal, deliveryFee, total, setQuantity, removeLine, catalogueLoading, catalogueError } = useStore()

  if (catalogueLoading) return <div className="grid min-h-64 place-items-center" role="status" aria-label="Loading cart"><div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" /></div>
  if (catalogueError) return <div role="alert" className="glass mx-auto max-w-lg p-6 text-center text-sm text-rose-400">{catalogueError}</div>

  if (!cartLines.length) {
    return <EmptyState icon={ShoppingBag} title="Your cart is empty" body="Add a design to begin a bespoke order." cta="Browse outfits" />
  }

  return (
    <div>
      <header className="animate-rise">
        <p className="eyebrow">Your selection</p>
        <h1 className="display mt-2 text-5xl">Shopping cart</h1>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="space-y-3" aria-label="Cart items">
          {cartLines.map((line) => (
            <article key={line.key} className="glass grid grid-cols-[5.25rem_1fr] gap-3 p-3 sm:grid-cols-[7rem_1fr_auto] sm:p-4">
              <Link to="/shop/product/$slug" params={{ slug: line.product.slug }} className="glass h-28 w-full overflow-hidden rounded-xl p-1 sm:h-32">
                <Photo src={line.product.images[0]} alt={line.product.name} widths={[224]} sizes="112px" ratio={7 / 8} position="top" className="rounded-lg" />
              </Link>
              <div className="min-w-0">
                <Link to="/shop/product/$slug" params={{ slug: line.product.slug }} className="font-bold hover:text-accent">{line.product.name}</Link>
                <p className="mt-1 text-xs text-muted">
                  {line.size ? `Size: ${line.size}` : ''}
                  {line.size && line.style ? ' · ' : ''}
                  {line.style ? `Style: ${line.style}` : ''}
                </p>
                <p className="mt-3 font-bold">{formatNaira(line.lineTotal)}</p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="field flex !h-10 !w-32 items-center justify-between !rounded-full !px-1">
                    <button type="button" className="icon-btn !h-8 !w-8" aria-label={`Decrease ${line.product.name} quantity`} onClick={() => setQuantity(line.key, line.quantity - 1)} disabled={line.quantity <= 1}>
                      <Minus size={14} />
                    </button>
                    <span className="text-sm font-bold" aria-label={`Quantity ${line.quantity}`}>{line.quantity}</span>
                    <button type="button" className="icon-btn !h-8 !w-8" aria-label={`Increase ${line.product.name} quantity`} onClick={() => setQuantity(line.key, line.quantity + 1)} disabled={line.quantity >= 20}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <button type="button" className="icon-btn !h-10 !w-10 text-rose-400" aria-label={`Remove ${line.product.name}`} onClick={() => removeLine(line.key)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>

        <aside className="glass h-fit p-5 sm:p-6 lg:sticky lg:top-28">
          <p className="eyebrow">Order summary</p>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between text-muted"><dt>{cartCount} item(s)</dt><dd>{formatNaira(subtotal)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>{formatNaira(deliveryFee)}</dd></div>
            <div className="hairline my-3" />
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatNaira(total)}</dd></div>
          </dl>
          <Link to="/shop/billing" className="btn btn-primary mt-6 w-full">PROCEED TO BILLING</Link>
          <Link to="/shop/catalogue" className="btn btn-glass mt-3 w-full">Continue shopping</Link>
        </aside>
      </div>
    </div>
  )
}
