-- Customer web-push subscriptions for AYO'S WEARS.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_customer_id_idx
  on public.push_subscriptions(customer_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Customers manage their own push subscriptions" on public.push_subscriptions;
create policy "Customers manage their own push subscriptions"
  on public.push_subscriptions
  for all
  to authenticated
  using (customer_id = (select auth.uid()))
  with check (customer_id = (select auth.uid()));

grant select, insert, update, delete on public.push_subscriptions to authenticated;
