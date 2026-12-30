-- Store a safe internal destination for tappable in-app notifications.
alter table public.notifications
  add column if not exists link text;

alter table public.notifications
  drop constraint if exists notifications_link_is_local_path;
alter table public.notifications
  add constraint notifications_link_is_local_path
  check (link is null or (left(link, 1) = '/' and left(link, 2) <> '//'));

-- Backfill older product announcement notifications where the product name is present in the message.
update public.notifications as n
set link = '/shop/product/' || p.slug
from public.products as p
where n.link is null
  and n.kind = 'announcement'
  and position(p.name in n.body) > 0;
