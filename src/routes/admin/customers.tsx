import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { adminCustomers } from '@/data/fixtures'
import { formatDate, formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'

export const Route = createFileRoute('/admin/customers')({
  head: () => seo({ title: 'Customers', description: 'View AYO’S WEARS customer information.', path: '/admin/customers', noindex: true }),
  component: AdminCustomers,
})

interface CustomerOrder {
  id: string
  reference: string
  status: string
  payment_status: string
  total: number
  created_at: string
  items: Array<{ name: string; quantity: number; size: string | null }>
}

interface CustomerRow {
  id: string
  email: string
  full_name: string
  phone: string
  city: string
  state: string
  created_at: string
  orders: CustomerOrder[]
}

function AdminCustomers() {
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(isSupabaseConfigured && !isPreviewMode)

  useEffect(() => {
    if (isPreviewMode) {
      setCustomers(adminCustomers.map((customer) => ({
        id: customer.id,
        email: customer.email,
        full_name: customer.name,
        phone: customer.phone,
        city: customer.city,
        state: '',
        created_at: customer.joined,
        orders: [],
      })))
      setLoading(false)
      return
    }
    if (!isSupabaseConfigured) {
      setError('Customer records require Supabase configuration.')
      setLoading(false)
      return
    }

    const supabase = getSupabaseClient()
    if (!supabase) {
      setError('Supabase is unavailable.')
      setLoading(false)
      return
    }

    let cancelled = false
    void (async () => {
      const { data, error: loadError } = await supabase
        .from('profiles')
        .select('id, email, full_name, phone, city, state, created_at')
        .eq('role', 'customer')
        .order('created_at', { ascending: false })

      if (loadError) {
        if (!cancelled) {
          setError(loadError.message)
          setLoading(false)
        }
        return
      }

      const profiles = data || []
      const customerIds = profiles.map((customer) => customer.id)
      const { data: orderRows, error: ordersError } = customerIds.length
        ? await supabase
            .from('orders')
            .select('id, customer_id, reference, status, payment_status, total, created_at')
            .in('customer_id', customerIds)
            .order('created_at', { ascending: false })
        : { data: [], error: null }

      if (ordersError) {
        if (!cancelled) {
          setError(ordersError.message)
          setLoading(false)
        }
        return
      }

      const orders = orderRows || []
      const orderIds = orders.map((order) => order.id)
      const { data: itemRows, error: itemsError } = orderIds.length
        ? await supabase
            .from('order_items')
            .select('order_id, name, quantity, size')
            .in('order_id', orderIds)
        : { data: [], error: null }

      if (itemsError) {
        if (!cancelled) {
          setError(itemsError.message)
          setLoading(false)
        }
        return
      }

      if (cancelled) return
      const itemsByOrder = new Map<string, CustomerOrder['items']>()
      for (const item of itemRows || []) {
        const currentItems = itemsByOrder.get(item.order_id) || []
        currentItems.push({ name: item.name, quantity: item.quantity, size: item.size })
        itemsByOrder.set(item.order_id, currentItems)
      }

      const ordersByCustomer = new Map<string, CustomerOrder[]>()
      for (const order of orders) {
        const customerOrders = ordersByCustomer.get(order.customer_id) || []
        customerOrders.push({
          id: order.id,
          reference: order.reference,
          status: order.status,
          payment_status: order.payment_status,
          total: order.total,
          created_at: order.created_at,
          items: itemsByOrder.get(order.id) || [],
        })
        ordersByCustomer.set(order.customer_id, customerOrders)
      }

      setCustomers(profiles.map((customer) => ({
        ...customer,
        orders: ordersByCustomer.get(customer.id) || [],
      })) as CustomerRow[])
      setLoading(false)
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const filteredCustomers = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return customers
    return customers.filter((customer) =>
      `${customer.full_name} ${customer.email} ${customer.phone}`.toLowerCase().includes(term),
    )
  }, [customers, query])

  return (
    <div>
      <header>
        <p className="eyebrow">Accounts</p>
        <h1 className="display mt-2 text-5xl">Customers</h1>
        <p className="mt-2 text-sm text-muted">Customer contact details and complete order history.</p>
      </header>

      <div className="glass mt-6 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-56 flex-1">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="field !pl-11"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email or phone"
            aria-label="Search customers"
          />
        </div>
        <p className="px-2 text-sm text-muted">{filteredCustomers.length} {filteredCustomers.length === 1 ? 'customer' : 'customers'}</p>
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}

      <div className="mt-4 space-y-3">
        {filteredCustomers.map((customer) => {
          const totalSpent = customer.orders.reduce((sum, order) => sum + order.total, 0)
          return (
            <article key={customer.id} className="glass overflow-hidden p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold">{customer.full_name || 'Unnamed customer'}</p>
                  <p className="mt-1 break-all text-sm text-muted">{customer.email || 'No email on profile'}</p>
                  <p className="mt-1 text-sm text-muted">{customer.phone || 'No phone number'}</p>
                  <p className="mt-1 text-xs text-muted">
                    {[customer.city, customer.state].filter(Boolean).join(', ') || 'Location not set'}
                    {' · '}Joined {formatDate(customer.created_at)}
                  </p>
                </div>
                <div className="rounded-xl border border-line px-3 py-2 text-right">
                  <p className="text-xs text-muted">{customer.orders.length} {customer.orders.length === 1 ? 'order' : 'orders'}</p>
                  <p className="mt-1 text-sm font-bold">{formatNaira(totalSpent)}</p>
                  <p className="text-xs text-muted">Order value</p>
                </div>
              </div>

              <div className="mt-4 border-t border-line pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Order history</p>
                {customer.orders.length ? (
                  <div className="mt-3 space-y-3">
                    {customer.orders.map((order) => (
                      <div key={order.id} className="rounded-xl border border-line p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">{order.reference}</p>
                            <p className="mt-1 text-xs text-muted">{formatDate(order.created_at)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold">{formatNaira(order.total)}</p>
                            <p className="mt-1 text-xs text-muted">{order.status.replaceAll('_', ' ')} · Payment: {order.payment_status}</p>
                          </div>
                        </div>
                        {order.items.length > 0 && (
                          <ul className="mt-3 space-y-1 text-xs text-muted">
                            {order.items.map((item, index) => (
                              <li key={`${order.id}-${index}`}>
                                {item.quantity} × {item.name}{item.size ? ` · ${item.size}` : ''}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">No orders placed yet.</p>
                )}
              </div>
            </article>
          )
        })}

        {loading && <div role="status" className="glass px-6 py-14 text-center text-sm text-muted">Loading customer records…</div>}
        {!loading && !error && !filteredCustomers.length && (
          <div className="glass px-6 py-14 text-center">
            <p className="display text-3xl">{query ? 'No matching customers' : 'No customers yet'}</p>
            <p className="mt-2 text-sm text-muted">{query ? 'Try another name, email or phone number.' : 'Registered customer accounts will appear here.'}</p>
          </div>
        )}
      </div>
    </div>
  )
}
