alter table public.profiles add column if not exists email text not null default '';

alter table public.orders drop constraint if exists orders_status_check;
update public.orders
set status = case status
  when 'awaiting_payment' then 'pending'
  when 'payment_confirmed' then 'pending'
  when 'ready' then 'ready_for_delivery'
  when 'dispatched' then 'shipped'
  else status
end;
alter table public.orders
  add constraint orders_status_check
  check (status in ('pending', 'processing', 'ready_for_delivery', 'shipped', 'delivered', 'cancelled'));

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in ('pending', 'paid', 'failed', 'refunded'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists store_settings_set_updated_at on public.store_settings;
create trigger store_settings_set_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

update public.profiles profile
set email = auth_user.email
from auth.users auth_user
where auth_user.id = profile.id and profile.email = '';

create or replace function public.create_customer_order(
  p_customer_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_address text,
  p_city text,
  p_state text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reference text := 'AYW-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_payment_reference text := 'PAY-' || v_reference;
  v_order_id uuid;
  v_item_count integer;
  v_available_count integer;
  v_invalid_count integer;
  v_subtotal bigint;
  v_delivery_fee integer;
  v_account jsonb;
  v_items_summary jsonb;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;

  if p_customer_id is null
    or length(trim(coalesce(p_customer_name, ''))) < 2
    or length(trim(coalesce(p_customer_phone, ''))) < 10
    or length(trim(coalesce(p_address, ''))) < 5
    or length(trim(coalesce(p_city, ''))) < 2
    or length(trim(coalesce(p_state, ''))) < 2
    or jsonb_typeof(p_items) <> 'array'
  then
    raise exception 'Invalid order details';
  end if;

  select count(*) into v_item_count from jsonb_array_elements(p_items);
  if v_item_count < 1 or v_item_count > 50 then
    raise exception 'Invalid order item count';
  end if;

  if not exists (
    select 1
    from public.profiles
    where id = p_customer_id and role = 'customer'
  ) then
    raise exception 'Customer account not found';
  end if;

  select manual_bank into v_account
  from public.store_settings
  where id = 1;
  if coalesce(length(trim(v_account->>'bankName')), 0) = 0
    or coalesce(length(trim(v_account->>'accountName')), 0) = 0
    or coalesce(length(trim(v_account->>'accountNumber')), 0) < 8
  then
    raise exception 'Manual bank transfer details are not configured';
  end if;

  select count(*) into v_invalid_count
  from jsonb_array_elements(p_items) as items(item)
  where coalesce(item->>'productId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or coalesce(item->>'quantity', '') !~ '^[1-9][0-9]?$'
    or case
      when coalesce(item->>'quantity', '') ~ '^[1-9][0-9]?$'
        then (item->>'quantity')::integer > 20
      else false
    end
    or length(coalesce(item->>'size', '')) > 80
    or length(coalesce(item->>'style', '')) > 80;
  if v_invalid_count > 0 then
    raise exception 'Invalid order item';
  end if;

  select count(distinct (item->>'productId')::uuid) into v_available_count
  from jsonb_array_elements(p_items) as items(item)
  join public.products product on product.id = (item->>'productId')::uuid
  where product.available;

  if v_available_count <> (
    select count(distinct item->>'productId')
    from jsonb_array_elements(p_items) as items(item)
  ) then
    raise exception 'One or more products are unavailable';
  end if;

  select coalesce(sum(product.price::bigint * (item->>'quantity')::integer), 0)
    into v_subtotal
  from jsonb_array_elements(p_items) as items(item)
  join public.products product on product.id = (item->>'productId')::uuid
  where product.available;

  select delivery_fee into v_delivery_fee
  from public.store_settings where id = 1;
  if v_delivery_fee is null or v_delivery_fee < 0 then
    raise exception 'Delivery fee is not configured';
  end if;
  if v_subtotal + v_delivery_fee > 2147483647 then
    raise exception 'Order total exceeds the supported amount';
  end if;

  update public.profiles
  set full_name = trim(p_customer_name),
      phone = trim(p_customer_phone),
      address = trim(p_address),
      city = trim(p_city),
      state = trim(p_state),
      updated_at = now()
  where id = p_customer_id;

  insert into public.orders (
    customer_id, reference, status, payment_status, payment_reference, payment_method,
    subtotal, delivery_fee, total, delivery_address, delivery_city, delivery_state
  )
  values (
    p_customer_id, v_reference, 'pending', 'pending', v_payment_reference, 'manual_bank_transfer',
    v_subtotal::integer, v_delivery_fee, (v_subtotal + v_delivery_fee)::integer, trim(p_address), trim(p_city), trim(p_state)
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
  join public.products product on product.id = (item->>'productId')::uuid;

  select jsonb_agg(jsonb_build_object('name', name, 'quantity', quantity))
  into v_items_summary
  from public.order_items
  where order_id = v_order_id;

  insert into public.payments (order_id, customer_id, reference, method, status, amount)
  values (v_order_id,   p_customer_id, v_payment_reference, 'manual_bank_transfer', 'pending', (v_subtotal + v_delivery_fee)::integer);

  insert into public.notifications (customer_id, kind, title, body)
  values (p_customer_id, 'order', 'Order submitted', v_reference || ' was submitted for manual bank-transfer payment.');

  return jsonb_build_object(
    'reference', v_reference,
    'payment_reference', v_payment_reference,
    'subtotal', v_subtotal,
    'delivery_fee', v_delivery_fee,
    'total', v_subtotal + v_delivery_fee,
    'items', coalesce(v_items_summary, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.create_customer_order(uuid, text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_customer_order(uuid, text, text, text, text, text, jsonb) to service_role;

create or replace function public.review_manual_payment(
  p_payment_id uuid,
  p_decision text,
  p_reason text,
  p_reviewer_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payments%rowtype;
  v_now timestamptz := now();
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if p_decision is null or p_decision not in ('paid', 'rejected') then
    raise exception 'Invalid payment decision';
  end if;
  if not exists (select 1 from public.profiles where id = p_reviewer_id and role = 'administrator') then
    raise exception 'Administrator access required';
  end if;

  select * into v_payment
  from public.payments
  where id = p_payment_id
  for update;
  if not found then
    raise exception 'Payment not found';
  end if;
  if v_payment.status in ('paid', 'refunded') then
    raise exception 'Payment is already finalized';
  end if;
  if p_decision = 'paid' and (
    v_payment.status <> 'submitted'
    or not exists (
      select 1
      from public.payment_proofs proof
      join storage.objects file
        on file.bucket_id = 'payment-proofs'
        and file.name = proof.path
      where proof.payment_id = p_payment_id
        and proof.customer_id = v_payment.customer_id
        and proof.status = 'submitted'
    )
  ) then
    raise exception 'A submitted payment proof is required';
  end if;
  if p_decision = 'rejected' and length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'A rejection reason is required';
  end if;

  update public.payments
  set status = p_decision,
      rejection_reason = case when p_decision = 'rejected' then trim(p_reason) else null end,
      reviewed_by = p_reviewer_id,
      reviewed_at = v_now,
      updated_at = v_now
  where id = p_payment_id;

  update public.payment_proofs
  set status = case when p_decision = 'paid' then 'verified' else 'rejected' end
  where payment_id = p_payment_id and status = 'submitted';

  update public.orders
  set payment_status = case when p_decision = 'paid' then 'paid' else 'failed' end,
      status = case when p_decision = 'paid' and status = 'pending' then 'processing' else status end,
      updated_at = v_now
  where id = v_payment.order_id;

  insert into public.notifications (customer_id, kind, title, body)
  values (
    v_payment.customer_id,
    'payment',
    case when p_decision = 'paid' then 'Payment verified' else 'Payment proof rejected' end,
    case when p_decision = 'paid'
      then 'Payment ' || v_payment.reference || ' was verified.'
      else 'Payment ' || v_payment.reference || ' was rejected. ' || trim(p_reason)
    end
  );

  return jsonb_build_object('status', p_decision, 'reference', v_payment.reference);
end;
$$;

revoke all on function public.review_manual_payment(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.review_manual_payment(uuid, text, text, uuid) to service_role;

create or replace function public.submit_manual_payment_proof(
  p_customer_id uuid,
  p_payment_id uuid,
  p_proof_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_path text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if not exists (
    select 1 from public.payments
    where id = p_payment_id
      and customer_id = p_customer_id
      and status in ('pending', 'rejected')
  ) then
    raise exception 'Payment cannot accept proof';
  end if;
  select path into v_path
  from public.payment_proofs
  where id = p_proof_id
    and payment_id = p_payment_id
    and customer_id = p_customer_id
    and status = 'submitted';
  if v_path is null or not exists (
    select 1 from storage.objects
    where bucket_id = 'payment-proofs' and name = v_path
  ) then
    raise exception 'Payment proof not found';
  end if;

  update public.payments
  set status = 'submitted',
      rejection_reason = null,
      updated_at = now()
  where id = p_payment_id;
end;
$$;

revoke all on function public.submit_manual_payment_proof(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.submit_manual_payment_proof(uuid, uuid, uuid) to service_role;

drop policy if exists "Customers create own orders" on public.orders;
drop policy if exists "Customers create own order items" on public.order_items;
drop policy if exists "Customers create own payments" on public.payments;

drop policy if exists "Customers submit own payment proofs" on public.payment_proofs;
create policy "Customers submit own payment proofs"
  on public.payment_proofs for insert
  to authenticated
  with check (
    customer_id = auth.uid()
    and (storage.foldername(path))[1] = auth.uid()::text
    and (storage.foldername(path))[2] = payment_id::text
    and exists (
      select 1 from public.payments p
      where p.id = payment_id
        and p.customer_id = auth.uid()
        and p.status in ('pending', 'rejected')
    )
  );

drop policy if exists "Customers upload own payment proof" on storage.objects;
create policy "Customers upload own payment proof" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and exists (
        select 1 from public.payments p
        where p.id::text = (storage.foldername(name))[2]
          and p.customer_id = auth.uid()
          and p.status in ('pending', 'rejected')
    )
  );

create index if not exists profiles_email_idx on public.profiles (email);
create index if not exists orders_customer_created_idx on public.orders (customer_id, created_at desc);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_created_idx on public.orders (status, created_at desc);
create index if not exists orders_payment_status_created_idx on public.orders (payment_status, created_at desc);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists product_images_product_sort_idx on public.product_images (product_id, sort_order);
create index if not exists notifications_customer_created_idx on public.notifications (customer_id, created_at desc);
create index if not exists payments_customer_created_idx on public.payments (customer_id, created_at desc);
create index if not exists payments_created_at_idx on public.payments (created_at desc);
create index if not exists payments_reviewed_by_idx on public.payments (reviewed_by);
create index if not exists payment_proofs_payment_created_idx on public.payment_proofs (payment_id, created_at desc);
create index if not exists payment_proofs_customer_created_idx on public.payment_proofs (customer_id, created_at desc);
create index if not exists announcements_created_at_idx on public.announcements (created_at desc);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, address, city, state) on public.profiles to authenticated;

revoke all on public.categories, public.products, public.product_images, public.store_settings, public.announcements from anon, authenticated;
grant select on public.categories, public.products, public.product_images, public.store_settings, public.announcements to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images, public.store_settings, public.announcements to authenticated;

revoke all on public.orders, public.order_items, public.payments, public.payment_proofs, public.notifications from anon, authenticated;
revoke update (read) on public.notifications from authenticated;
grant select on public.orders, public.order_items, public.payments, public.payment_proofs, public.notifications to authenticated;
grant update, delete on public.orders to authenticated;
grant insert, update, delete on public.order_items to authenticated;
grant insert on public.payment_proofs to authenticated;
grant update (read) on public.notifications to authenticated;

revoke all on function public.create_customer_order(uuid, text, text, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.review_manual_payment(uuid, text, text, uuid) from public, anon, authenticated;
revoke all on function public.submit_manual_payment_proof(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.create_customer_order(uuid, text, text, text, text, text, jsonb) to service_role;
grant execute on function public.review_manual_payment(uuid, text, text, uuid) to service_role;
grant execute on function public.submit_manual_payment_proof(uuid, uuid, uuid) to service_role;
revoke all on function public.is_administrator() from public, anon;
grant execute on function public.is_administrator() to authenticated, service_role;
