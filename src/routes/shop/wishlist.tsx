import { createFileRoute } from '@tanstack/react-router'
import { Heart } from 'lucide-react'
import { EmptyState } from '@/components/Empty'
import { ProductCard } from '@/components/ProductCard'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'

export const Route = createFileRoute('/shop/wishlist')({
  head: () => seo({ title: 'Wishlist', description: 'Your saved AYO’S WEARS designs.', path: '/shop/wishlist', noindex: true }),
  component: WishlistPage,
})

function WishlistPage() {
  const { wishlist, products, catalogueLoading, catalogueError } = useStore()
  if (catalogueLoading) return <div className="grid min-h-64 place-items-center" role="status" aria-label="Loading wishlist"><div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" /></div>
  if (catalogueError) return <div role="alert" className="glass mx-auto max-w-lg p-6 text-center text-sm text-rose-400">{catalogueError}</div>
  const saved = products.filter((product) => wishlist.includes(product.id))

  if (!saved.length) {
    return <EmptyState icon={Heart} title="Nothing saved yet" body="Tap the heart on a design to keep it in your wishlist." cta="Explore outfits" />
  }

  return (
    <div>
      <header className="animate-rise">
        <p className="eyebrow">Saved designs</p>
        <h1 className="display mt-2 text-5xl">Your wishlist</h1>
      </header>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
        {saved.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </div>
  )
}
