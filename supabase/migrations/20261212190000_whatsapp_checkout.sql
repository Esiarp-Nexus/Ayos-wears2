alter table public.profiles
  add column if not exists whatsapp_number text not null default '',
  add column if not exists country text not null default '',
  add column if not exists delivery_instructions text not null default '';

alter table public.orders
  add column if not exists customer_name text not null default '',
  add column if not exists customer_email text not null default '',
  add column if not exists customer_phone text not null default '',
  add column if not exists customer_whatsapp text not null default '',
  add column if not exists country text not null default '',
  add column if not exists request_key text;

create unique index if not exists orders_request_key_unique
  on public.orders(request_key)
  where request_key is not null;

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 20),
  size text not null default '',
  style text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, product_id, size, style)
);

alter table public.cart_items enable row level security;

drop policy if exists "Customers manage own cart" on public.cart_items;
create policy "Customers manage own cart"
  on public.cart_items for all
  to authenticated
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());

alter table public.store_settings
  alter column whatsapp_number set default '+2349134320637';

insert into public.store_settings (id, whatsapp_number)
values (1, '+2349134320637')
on conflict (id) do update
set whatsapp_number = case
  when coalesce(public.store_settings.whatsapp_number, '') = '' then '+2349134320637'
  else public.store_settings.whatsapp_number
end;

alter table public.orders drop constraint if exists orders_status_check;

update public.orders
set status = case status
  when 'pending' then 'Awaiting Confirmation'
  when 'processing' then 'Processing'
  when 'ready_for_delivery' then 'Processing'
  when 'shipped' then 'Dispatched'
  when 'delivered' then 'Delivered'
  when 'cancelled' then 'Cancelled'
  else 'Awaiting Confirmation'
end;

alter table public.orders
  add constraint orders_status_check
  check (status in (
    'Awaiting Confirmation',
    'Confirmed',
    'Processing',
    'Dispatched',
    'Delivered',
    'Cancelled'
  ));

drop function if exists public.create_customer_order(uuid, text, text, text, text, text, jsonb);

create or replace function public.create_customer_order(
  p_customer_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_customer_whatsapp text,
  p_customer_email text,
  p_country text,
  p_address text,
  p_city text,
  p_state text,
  p_delivery_instructions text,
  p_items jsonb,
  p_request_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reference text;
  v_order_id uuid;
  v_subtotal bigint;
  v_delivery_fee integer;
  v_existing public.orders%rowtype;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;

  if p_customer_id is null
    or length(trim(coalesce(p_customer_name, ''))) < 2
    or length(trim(coalesce(p_customer_phone, ''))) < 10
    or length(trim(coalesce(p_customer_whatsapp, ''))) < 10
    or length(trim(coalesce(p_address, ''))) < 5
    or length(trim(coalesce(p_city, ''))) < 2
    or length(trim(coalesce(p_state, ''))) < 2
    or length(trim(coalesce(p_request_key, ''))) < 8
    or jsonb_typeof(p_items) <> 'array'
  then
    raise exception 'Invalid order details';
  end if;

  select * into v_existing
  from public.orders
  where customer_id = p_customer_id and request_key = p_request_key;

  if found then
    return jsonb_build_object(
      'reference', v_existing.reference,
      'subtotal', v_existing.subtotal,
      'delivery_fee', v_existing.delivery_fee,
      'total', v_existing.total,
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('name', name, 'quantity', quantity))
        from public.order_items
        where order_id = v_existing.id
      ), '[]'::jsonb),
      'duplicate', true
    );
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as items(item)
    left join public.products product
      on product.id = case
        when coalesce(item->>'productId', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then (item->>'productId')::uuid
        else null
      end
    where coalesce(item->>'productId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or product.id is null
      or not product.available
  ) then
    raise exception 'One or more products are unavailable';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as items(item)
    where coalesce(item->>'quantity', '') !~ '^[1-9][0-9]?$'
      or (item->>'quantity')::integer > 20
      or length(coalesce(item->>'size', '')) > 80
      or length(coalesce(item->>'style', '')) > 80
  ) then
    raise exception 'Invalid order item';
  end if;

  select coalesce(sum(product.price::bigint * (item->>'quantity')::integer), 0)
  into v_subtotal
  from jsonb_array_elements(p_items) as items(item)
  join public.products product on product.id = (item->>'productId')::uuid
  where product.available;

  v_delivery_fee := 0;

  if v_subtotal < 1 or v_subtotal + v_delivery_fee > 2147483647 then
    raise exception 'Invalid order total';
  end if;

  v_reference := 'AYW-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  update public.profiles
  set full_name = trim(p_customer_name),
      phone = trim(p_customer_phone),
      whatsapp_number = trim(p_customer_whatsapp),
      email = coalesce(nullif(trim(p_customer_email), ''), email),
      country = trim(p_country),
      address = trim(p_address),
      city = trim(p_city),
      state = trim(p_state),
      delivery_instructions = trim(p_delivery_instructions),
      updated_at = now()
  where id = p_customer_id;

  insert into public.orders (
    customer_id, reference, status, payment_status, payment_method,
    subtotal, delivery_fee, total, delivery_address, delivery_city, delivery_state,
    delivery_instructions, customer_name, customer_email, customer_phone,
    customer_whatsapp, country, request_key
  )
  values (
    p_customer_id, v_reference, 'Awaiting Confirmation', 'pending', 'whatsapp',
    v_subtotal::integer, v_delivery_fee, (v_subtotal + v_delivery_fee)::integer,
    trim(p_address), trim(p_city), trim(p_state), trim(p_delivery_instructions),
    trim(p_customer_name), trim(p_customer_email), trim(p_customer_phone),
    trim(p_customer_whatsapp), trim(p_country), p_request_key
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, name, image, price, quantity, size, style)
  select
    v_order_id,
    product.id::text,
    product.name,
    (select image.path from public.product_images image where image.product_id = product.id order by image.sort_order limit 1),
    product.price,
    (item->>'quantity')::integer,
    nullif(item->>'size', ''),
    nullif(item->>'style', '')
  from jsonb_array_elements(p_items) as items(item)
  join public.products product on product.id = (item->>'productId')::uuid
  where product.available;

  insert into public.notifications (customer_id, kind, title, body)
  values (
    p_customer_id,
    'order',
    'Order request submitted',
    v_reference || ' is awaiting confirmation.'
  );

  return jsonb_build_object(
    'reference', v_reference,
    'subtotal', v_subtotal,
    'delivery_fee', v_delivery_fee,
    'total', v_subtotal + v_delivery_fee,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('name', name, 'quantity', quantity))
      from public.order_items
      where order_id = v_order_id
    ), '[]'::jsonb),
    'duplicate', false
  );
end;
$$;

revoke all on function public.create_customer_order(uuid, text, text, text, text, text, text, text, text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_customer_order(uuid, text, text, text, text, text, text, text, text, text, jsonb, text) to service_role;
