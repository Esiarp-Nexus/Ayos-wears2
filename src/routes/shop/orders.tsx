import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowRight, Package } from 'lucide-react'
import { EmptyState } from '@/components/Empty'
import { Photo } from '@/components/Photo'
import { OrderTimeline, StatusBadge } from '@/components/OrderParts'
import { getOwnOrders } from '@/lib/orders'
import { formatDate, formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'
import type { Order } from '@/data/fixtures'

export const Route = createFileRoute('/shop/orders')({
  head: () => seo({ title: 'My Orders', description: 'View and track your AYO’S WEARS orders.', path: '/shop/orders', noindex: true }),
  component: CustomerOrders,
})

function CustomerOrders() {
  const { customer } = useStore()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getOwnOrders(customer).then((result) => {
      if (!active) return
      setOrders(result.orders)
      setError(result.error)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [customer])

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading orders">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" />
      </div>
    )
  }

  if (error) {
    return <div className="glass mx-auto max-w-lg p-6 text-center text-sm text-rose-400">{error}</div>
  }

  if (!orders.length) {
    return <EmptyState icon={Package} title="No orders yet" body="Your order history will appear here after your first purchase." cta="Browse the catalogue" />
  }

  return (
    <div>
      <header className="animate-rise">
        <p className="eyebrow">Order history</p>
        <h1 className="display mt-2 text-5xl">My orders</h1>
      </header>

      <div className="mt-6 space-y-4">
        {orders.map((order) => (
          <article key={order.reference} className="glass p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted">{formatDate(order.createdAt, true)}</p>
                <p className="mt-1 font-bold">{order.reference}</p>
              </div>
              <StatusBadge status={order.status} />
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <div className="flex -space-x-2">
                  {order.items.slice(0, 4).map((item) => (
                    <span key={`${order.reference}-${item.productId}`} className="glass h-16 w-14 overflow-hidden rounded-xl p-1">
                      <Photo src={item.image} alt={item.name} widths={[112]} sizes="56px" ratio={7 / 8} position="top" className="rounded-lg" />
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-sm text-muted">
                  {order.items.reduce((count, item) => count + item.quantity, 0)} item(s) · <span className="font-bold text-ink">{formatNaira(order.total)}</span>
                </p>
              </div>
              <Link to="/shop/order/$reference" params={{ reference: order.reference }} className="btn btn-glass">
                Track order <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-6 border-t border-line pt-5">
              <OrderTimeline status={order.status} />
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
