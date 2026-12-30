import { createFileRoute } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import { EmptyState } from '@/components/Empty'
import { formatDate } from '@/lib/format'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'

export const Route = createFileRoute('/shop/notifications')({
  head: () => seo({ title: 'Notifications', description: 'Your AYO’S WEARS order and account notifications.', path: '/shop/notifications', noindex: true }),
  component: NotificationsPage,
})

function NotificationsPage() {
  const { notifications, markAllRead, unreadCount, notificationsLoading, notificationsError } = useStore()

  if (notificationsLoading) {
    return <div className="grid min-h-64 place-items-center" role="status" aria-label="Loading notifications"><div className="h-10 w-10 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" /></div>
  }
  if (notificationsError) {
    return <div role="alert" className="glass mx-auto max-w-lg p-6 text-center text-sm text-rose-400">{notificationsError}</div>
  }
  if (!notifications.length) {
    return <EmptyState icon={Bell} title="No notifications" body="Order updates and shop announcements will appear here." cta="Back to boutique" />
  }

  return (
    <div>
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Updates</p>
          <h1 className="display mt-2 text-5xl">Notifications</h1>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-glass" onClick={markAllRead}>Mark all read</button>
        )}
      </header>
      <ul className="mt-6 space-y-3">
        {notifications.map((notification) => (
          <li key={notification.id}>
            <a href={notification.link || undefined} className={`glass flex gap-4 p-5 ${notification.link ? 'transition hover:border-accent/50 hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent' : ''}`}>
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read ? 'bg-transparent' : 'bg-accent'}`} />
              <div className="min-w-0 flex-1">
                <p className="font-bold">{notification.title}</p>
                <p className="mt-1 text-sm text-muted">{notification.body}</p>
                <p className="mt-2 text-xs text-muted">{formatDate(notification.createdAt, true)}</p>
              </div>
              {notification.link && <span className="self-center text-xs font-semibold text-accent">View piece →</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
