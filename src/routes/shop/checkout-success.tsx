import { createFileRoute, Link } from '@tanstack/react-router'
import { CircleCheck, Package } from 'lucide-react'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'
import { getOwnOrder } from '@/lib/orders'
import { useEffect, useState } from 'react'

type CheckoutSuccessSearch = { ref?: string }

export const Route = createFileRoute('/shop/checkout-success')({
  validateSearch: (search: Record<string, unknown>): CheckoutSuccessSearch => ({
    ref: typeof search.ref === 'string' ? search.ref : undefined,
  }),
  head: () => seo({ title: 'Order Submitted', description: 'Your WhatsApp order request has been submitted.', path: '/shop/checkout-success', noindex: true }),
  component: CheckoutSuccess,
})

function CheckoutSuccess() {
  const { ref } = Route.useSearch()
  const { customer } = useStore()
  const [items, setItems] = useState<string[]>([])
  useEffect(() => {
    if (!ref) return
    getOwnOrder(ref, customer).then((result) => {
      if (result.order) setItems(result.order.items.map((item) => item.name))
    })
  }, [ref, customer])
  const reference = ref || ''
  if (!reference) {
    return <div className="glass mx-auto max-w-xl p-8 text-center"><h1 className="display text-3xl">No order reference</h1><p className="mt-2 text-sm text-muted">Submit an order through checkout to see its confirmation.</p><Link to="/shop/cart" className="btn btn-primary mt-6">Back to cart</Link></div>
  }

  return (
    <div className="mx-auto max-w-xl text-center">
      <div className="glass animate-rise p-7 sm:p-10">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-400/15 text-emerald-400"><CircleCheck size={30} /></span>
        <p className="eyebrow mt-5">Order submitted</p>
        <h1 className="display mt-2 text-4xl">Reference {reference}</h1>
        <p className="mt-3 text-sm leading-6 text-muted">Your order request is saved. Press Send in WhatsApp to send it to the store. Payment and delivery arrangements are confirmed personally.</p>
        {items.length > 0 && <p className="mt-3 text-xs text-muted">{items.join(' · ')}</p>}
        <div className="mt-6 grid gap-3">
          <Link to="/shop/orders" className="btn btn-primary"><Package size={17} /> View order history</Link>
        </div>
      </div>
    </div>
  )
}
