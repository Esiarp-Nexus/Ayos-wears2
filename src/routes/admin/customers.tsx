import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { adminCustomers } from '@/data/fixtures'
import { formatDate } from '@/lib/format'
import { seo } from '@/lib/seo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'

export const Route = createFileRoute('/admin/customers')({
  head: () => seo({ title: 'Customers', description: 'View AYO’S WEARS customer information.', path: '/admin/customers', noindex: true }),
  component: AdminCustomers,
})

interface CustomerRow { id: string; email: string; full_name: string; phone: string; city: string; state: string; created_at: string }

function AdminCustomers() {
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (isPreviewMode) {
      setCustomers(adminCustomers.map((customer) => ({ id: customer.id, email: customer.email, full_name: customer.name, phone: customer.phone, city: customer.city, state: '', created_at: customer.joined })))
      return
    }
    if (!isSupabaseConfigured) {
      setError('Customer records require Supabase configuration.')
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) return setError('Supabase is unavailable.')
    supabase.from('profiles').select('id, email, full_name, phone, city, state, created_at').eq('role', 'customer').then(({ data, error: loadError }) => {
      if (loadError) setError(loadError.message)
      setCustomers((data || []) as CustomerRow[])
    })
  }, [])

  return (
    <div>
      <header><p className="eyebrow">Accounts</p><h1 className="display mt-2 text-5xl">Customers</h1></header>
      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
      <div className="mt-6 space-y-3">
        {customers.map((customer) => (
          <article key={customer.id} className="glass p-4 sm:p-5"><p className="font-bold">{customer.full_name || 'Unnamed customer'}</p><p className="mt-1 text-sm text-muted">{customer.email}</p><p className="mt-1 text-sm text-muted">{customer.phone}</p><p className="mt-1 text-xs text-muted">{[customer.city, customer.state].filter(Boolean).join(', ') || 'Location not set'} · Joined {formatDate(customer.created_at)}</p></article>
        ))}
        {!customers.length && <div className="glass px-6 py-14 text-center"><p className="display text-3xl">No customers yet</p></div>}
      </div>
    </div>
  )
}
