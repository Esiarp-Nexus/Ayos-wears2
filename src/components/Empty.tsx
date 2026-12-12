import { Link } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'

export function EmptyState({ icon: Icon, title, body, cta = 'Browse the catalogue' }: { icon: LucideIcon; title: string; body: string; cta?: string }) {
  return (
    <div className="glass animate-rise mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-14 text-center">
      <span className="icon-btn !h-16 !w-16">
        <Icon size={26} />
      </span>
      <h2 className="display text-3xl">{title}</h2>
      <p className="max-w-sm text-sm text-muted">{body}</p>
      <Link to="/shop/catalogue" className="btn btn-primary mt-2">
        {cta}
      </Link>
    </div>
  )
}
