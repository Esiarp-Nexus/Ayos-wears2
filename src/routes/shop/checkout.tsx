import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/shop/checkout')({
  head: () => seo({ title: 'Checkout', description: 'Choose products for WhatsApp checkout.', path: '/shop/checkout', noindex: true }),
  component: CheckoutRedirect,
})

function CheckoutRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    void navigate({ to: '/shop/billing', replace: true })
  }, [navigate])
  return <div role="status" className="grid min-h-64 place-items-center text-sm text-muted">Opening billing selection…</div>
}
