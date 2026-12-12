create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  collection text not null check (collection in ('men', 'women')),
  image text not null default '',
  blurb text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  price integer not null check (price >= 0),
  description text not null default '',
  details text[] not null default '{}',
  sizes text[] not null default '{}',
  styles text[] not null default '{}',
  available boolean not null default true,
  featured boolean not null default false,
  new_arrival boolean not null default false,
  popular boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'AYO''S WEARS',
  whatsapp_number text not null default '',
  delivery_fee integer not null default 0,
  contact_email text not null default '',
  contact_phone text not null default '',
  banner jsonb not null default '{}'::jsonb,
  manual_bank jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references auth.users(id) on delete cascade,
  kind text not null check (kind in ('payment', 'order', 'announcement')),
  title text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  customer_id uuid not null references auth.users(id) on delete cascade,
  reference text not null unique,
  method text not null default 'manual_bank_transfer',
  status text not null default 'pending'
    check (status in ('pending', 'submitted', 'paid', 'rejected', 'refunded')),
  amount integer not null check (amount >= 0),
  rejection_reason text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  path text not null,
  mime_type text,
  file_size integer,
  status text not null default 'submitted'
    check (status in ('submitted', 'verified', 'rejected')),
  submitted_note text,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.store_settings enable row level security;
alter table public.announcements enable row level security;
alter table public.notifications enable row level security;
alter table public.payments enable row level security;
alter table public.payment_proofs enable row level security;

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories for select using (true);
drop policy if exists "Public read products" on public.products;
create policy "Public read products" on public.products for select using (true);
drop policy if exists "Public read product images" on public.product_images;
create policy "Public read product images" on public.product_images for select using (true);
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings for select using (true);
drop policy if exists "Public read announcements" on public.announcements;
create policy "Public read announcements" on public.announcements for select using (published);

drop policy if exists "Customers read own notifications" on public.notifications;
create policy "Customers read own notifications" on public.notifications for select
  to authenticated
  using (customer_id = auth.uid() or customer_id is null or public.is_administrator());

drop policy if exists "Customers update own notification read state" on public.notifications;
create policy "Customers update own notification read state" on public.notifications
  for update to authenticated
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());
revoke update on public.notifications from authenticated;
grant update (read) on public.notifications to authenticated;

drop policy if exists "Customers read own payments" on public.payments;
create policy "Customers read own payments" on public.payments for select
  to authenticated
  using (customer_id = auth.uid() or public.is_administrator());

drop policy if exists "Customers read own payment proofs" on public.payment_proofs;
create policy "Customers read own payment proofs" on public.payment_proofs for select
  to authenticated
  using (customer_id = auth.uid() or public.is_administrator());

drop policy if exists "Customers submit own payment proofs" on public.payment_proofs;
create policy "Customers submit own payment proofs" on public.payment_proofs for insert
  to authenticated
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.payments p
      where p.id = payment_id and p.customer_id = auth.uid()
    )
  );

drop policy if exists "Administrators manage categories" on public.categories;
create policy "Administrators manage categories" on public.categories
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage products" on public.products;
create policy "Administrators manage products" on public.products
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage product images" on public.product_images;
create policy "Administrators manage product images" on public.product_images
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage settings" on public.store_settings;
create policy "Administrators manage settings" on public.store_settings
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage announcements" on public.announcements;
create policy "Administrators manage announcements" on public.announcements
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage notifications" on public.notifications;
create policy "Administrators manage notifications" on public.notifications
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage payments" on public.payments;
create policy "Administrators manage payments" on public.payments
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage payment proofs" on public.payment_proofs;
create policy "Administrators manage payment proofs" on public.payment_proofs
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage orders" on public.orders;
create policy "Administrators manage orders" on public.orders
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Administrators manage order items" on public.order_items;
create policy "Administrators manage order items" on public.order_items
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

drop policy if exists "Customers create own orders" on public.orders;
create policy "Customers create own orders" on public.orders
  for insert to authenticated
  with check (auth.uid() = customer_id);

drop policy if exists "Customers create own order items" on public.order_items;
create policy "Customers create own order items" on public.order_items
  for insert to authenticated
  with check (exists (
    select 1 from public.orders o
    where o.id = order_id and o.customer_id = auth.uid()
  ));

drop policy if exists "Customers create own payments" on public.payments;
create policy "Customers create own payments" on public.payments
  for insert to authenticated
  with check (auth.uid() = customer_id);

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update
set public = true,
    file_size_limit = 8388608,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Customers upload own payment proof" on storage.objects;
create policy "Customers upload own payment proof" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Customers read own payment proof files" on storage.objects;
create policy "Customers read own payment proof files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_administrator()
    )
  );

drop policy if exists "Administrators manage product images storage" on storage.objects;
create policy "Administrators manage product images storage" on storage.objects
  for all to authenticated
  using (bucket_id = 'product-images' and public.is_administrator())
  with check (bucket_id = 'product-images' and public.is_administrator());

drop policy if exists "Administrators read payment proof files" on storage.objects;
create policy "Administrators read payment proof files" on storage.objects
  for select to authenticated
  using (bucket_id = 'payment-proofs' and public.is_administrator());
