import { Check, X } from 'lucide-react'
import { ORDER_FLOW, STATUS_LABEL, type OrderStatus } from '@/data/fixtures'

const tone: Record<OrderStatus, string> = {
  'Awaiting Confirmation': 'bg-amber-400/15 text-amber-500 ring-amber-400/30',
  Confirmed: 'bg-sky-400/15 text-sky-400 ring-sky-400/30',
  Processing: 'bg-indigo-400/15 text-indigo-400 ring-indigo-400/30',
  Dispatched: 'bg-blue-400/15 text-blue-400 ring-blue-400/30',
  Delivered: 'bg-emerald-400/15 text-emerald-500 ring-emerald-400/30',
  Cancelled: 'bg-rose-400/15 text-rose-400 ring-rose-400/30',
  pending: 'bg-amber-400/15 text-amber-500 ring-amber-400/30',
  ready_for_delivery: 'bg-cyan-400/15 text-cyan-500 ring-cyan-400/30',
  shipped: 'bg-blue-400/15 text-blue-400 ring-blue-400/30',
  processing: 'bg-indigo-400/15 text-indigo-400 ring-indigo-400/30',
  delivered: 'bg-emerald-400/15 text-emerald-500 ring-emerald-400/30',
  cancelled: 'bg-rose-400/15 text-rose-400 ring-rose-400/30',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wider ring-1 ${tone[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-2 text-sm text-rose-400">
        <X size={16} /> This order was cancelled.
      </div>
    )
  }
  const normalized: OrderStatus =
    status === 'pending' ? 'Awaiting Confirmation'
      : status === 'ready_for_delivery' ? 'Processing'
        : status === 'shipped' ? 'Dispatched'
          : status
  const current = ORDER_FLOW.findIndex((s) => s.key === normalized)
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {ORDER_FLOW.map((step, i) => {
        const done = i <= current
        return (
          <li key={step.key} className="flex flex-col items-center text-center" aria-current={i === current ? 'step' : undefined}>
            <div className="flex w-full items-center">
              <span className={`h-[2px] flex-1 rounded ${i === 0 ? 'opacity-0' : done ? 'bg-accent' : 'bg-line'}`} />
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[0.7rem] font-bold transition ${
                  done ? 'border-transparent bg-accent text-accent-ink shadow-[0_0_18px_-2px_var(--accent)]' : 'border-line text-muted'
                }`}
              >
                {done ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span className={`h-[2px] flex-1 rounded ${i === ORDER_FLOW.length - 1 ? 'opacity-0' : i < current ? 'bg-accent' : 'bg-line'}`} />
            </div>
            <span className={`mt-2 text-[0.62rem] font-semibold leading-tight sm:text-xs ${done ? 'text-ink' : 'text-muted'}`}>{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}
