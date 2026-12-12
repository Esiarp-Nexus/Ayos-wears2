import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Loader2, LogOut } from 'lucide-react'
import { Field } from '@/components/AuthShell'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'

export const Route = createFileRoute('/shop/profile')({
  head: () => seo({ title: 'Profile', description: 'Manage your AYO’S WEARS customer profile.', path: '/shop/profile', noindex: true }),
  component: CustomerProfile,
})

function CustomerProfile() {
  const { customer, updateCustomer, signOut, notify } = useStore()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const phone = String(form.get('phone') ?? '').trim()
    const whatsappNumber = String(form.get('whatsappNumber') ?? '').trim()
    const country = String(form.get('country') ?? '').trim()
    const address = String(form.get('address') ?? '').trim()
    const city = String(form.get('city') ?? '').trim()
    const state = String(form.get('state') ?? '').trim()
    const deliveryInstructions = String(form.get('deliveryInstructions') ?? '').trim()
    if (name.length < 2) return setError('Enter your full name.')
    if (!/^\+?[\d\s-]{10,16}$/.test(phone)) return setError('Enter a valid phone number.')
    if (!/^\+?[\d\s-]{10,16}$/.test(whatsappNumber)) return setError('Enter a valid WhatsApp number.')
    if (!country) return setError('Enter your country.')
    if (address.length < 5 || city.length < 2 || state.length < 2) return setError('Complete your delivery address.')
    setBusy(true)
    setError('')
    const result = await updateCustomer({ name, phone, whatsappNumber, country, address, city, state, deliveryInstructions })
    setBusy(false)
    if (!result.ok) return setError(result.message)
    notify(result.message)
  }

  async function handleSignOut() {
    await signOut()
    await navigate({ to: '/' })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="animate-rise">
        <p className="eyebrow">Account</p>
        <h1 className="display mt-2 text-5xl">Your profile</h1>
        <p className="mt-2 text-sm text-muted">Your delivery and contact details for future orders.</p>
      </header>

      <form onSubmit={onSubmit} className="glass mt-6 p-5 sm:p-7" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" id="name" defaultValue={customer?.name ?? ''} autoComplete="name" required />
          <Field label="Email address" id="email" type="email" value={customer?.email ?? ''} readOnly />
          <Field label="Phone number" id="phone" type="tel" defaultValue={customer?.phone ?? ''} autoComplete="tel" required />
          <Field label="WhatsApp number" id="whatsappNumber" type="tel" defaultValue={customer?.whatsappNumber ?? customer?.phone ?? ''} autoComplete="tel" required />
          <Field label="Country" id="country" defaultValue={customer?.country ?? ''} autoComplete="country-name" required />
          <Field label="City" id="city" defaultValue={customer?.city ?? ''} autoComplete="address-level2" />
          <div>
            <Field label="Address" id="address" defaultValue={customer?.address ?? ''} autoComplete="street-address" />
          </div>
          <Field label="State" id="state" defaultValue={customer?.state ?? ''} autoComplete="address-level1" />
          <div className="sm:col-span-2">
            <Field label="Additional delivery instructions" id="deliveryInstructions" defaultValue={customer?.deliveryInstructions ?? ''} />
          </div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-400">{error}</p>}
        <button type="submit" className="btn btn-primary mt-6" disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : null}
          Save profile
        </button>
      </form>

      <button type="button" onClick={handleSignOut} className="btn btn-glass mt-4 text-rose-400">
        <LogOut size={16} /> Sign out
      </button>
    </div>
  )
}
