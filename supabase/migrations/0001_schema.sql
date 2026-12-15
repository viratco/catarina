-- Catarina room services: schema, row-level security and the functions the app calls.
--
-- How access works:
--   * Every table has row-level security ON and no policies, and anon/authenticated
--     have no table or function privileges. The publishable (anon) key can read or
--     write nothing.
--   * The app's server (Vercel) holds the secret key (service_role) and calls only
--     the functions below. Guest pages never talk to Supabase directly.
--   * The guest functions validate everything themselves (room exists and is open,
--     items exist and are available, quantities, lengths, a per-room rate limit).
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One row of property-wide settings.
create table if not exists public.settings (
  id boolean primary key default true check (id),
  property_name text not null default 'Catarina by Sandane Homes',
  -- Optional. When set, guests also see a "phone the caretaker" link.
  staff_phone text not null default '',
  -- Shown above the breakfast menu, e.g. '8:00 am to 11:00 am'.
  breakfast_hours text not null default '',
  show_prices boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Added Dec 2026: the "next stay" card on the room page. Empty = hidden.
-- WhatsApp number in international digits (e.g. 9198xxxxxxxx) for booking the next stay direct.
alter table public.settings add column if not exists booking_whatsapp text not null default ''
  check (booking_whatsapp ~ '^[0-9]{0,15}$');
-- Optional line under it, e.g. a perk for booking direct. Only what the owner has confirmed.
alter table public.settings add column if not exists book_direct_note text not null default ''
  check (length(book_direct_note) <= 160);
-- Review link (e.g. the Google review link once the listing is verified).
alter table public.settings add column if not exists review_url text not null default ''
  check (review_url = '' or (review_url ~ '^https://' and length(review_url) <= 300));

create table if not exists public.rooms (
  number int primary key check (number between 1 and 999),
  name text not null check (length(name) between 1 and 60),
  wifi_ssid text not null default '' check (length(wifi_ssid) <= 64),
  wifi_password text not null default '' check (length(wifi_password) <= 64),
  -- Off = the room page still shows Wi-Fi, but guests cannot send requests or orders
  -- (use it when the room is empty so an old QR photo cannot order breakfast).
  accepting_requests boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'Breakfast' check (length(category) between 1 and 40),
  name text not null check (length(name) between 1 and 80),
  description text not null default '' check (length(description) <= 200),
  -- Rupees. Null = no price shown for this item.
  price numeric(10, 2) check (price is null or price >= 0),
  veg boolean not null default true,
  available boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  room_number int not null references public.rooms (number) on update cascade,
  kind text not null check (kind in ('call_staff', 'towels', 'cleaning', 'water', 'bedding', 'other')),
  message text not null default '' check (length(message) <= 500),
  status text not null default 'new' check (status in ('new', 'in_progress', 'done', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.breakfast_orders (
  id uuid primary key default gen_random_uuid(),
  room_number int not null references public.rooms (number) on update cascade,
  -- Snapshot at order time: [{item_id, name, qty, price}]. Menu edits never change past orders.
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  -- Null when any item had no price.
  total numeric(10, 2),
  note text not null default '' check (length(note) <= 500),
  deliver_at text not null default 'As soon as possible' check (length(deliver_at) between 1 and 40),
  status text not null default 'new' check (status in ('new', 'preparing', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Staff phones that turned on notifications (Web Push). One row per phone/browser.
create table if not exists public.push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  label text not null default '' check (length(label) <= 120),
  created_at timestamptz not null default now()
);

-- Hindi translation of the guest's own words, for staff (filled in by the server just after sending).
alter table public.service_requests add column if not exists message_hi text not null default ''
  check (length(message_hi) <= 1000);
alter table public.breakfast_orders add column if not exists note_hi text not null default ''
  check (length(note_hi) <= 1000);

create index if not exists service_requests_room_created on public.service_requests (room_number, created_at desc);
create index if not exists service_requests_created on public.service_requests (created_at desc);
create index if not exists breakfast_orders_room_created on public.breakfast_orders (room_number, created_at desc);
create index if not exists breakfast_orders_created on public.breakfast_orders (created_at desc);

-- ---------------------------------------------------------------------------
-- Row-level security: on everywhere, no policies. Only service_role gets in.
-- ---------------------------------------------------------------------------

alter table public.settings enable row level security;
alter table public.rooms enable row level security;
alter table public.menu_items enable row level security;
alter table public.service_requests enable row level security;
alter table public.breakfast_orders enable row level security;
alter table public.push_subscriptions enable row level security;

revoke all on public.settings, public.rooms, public.menu_items, public.service_requests, public.breakfast_orders,
  public.push_subscriptions
  from anon, authenticated;
grant select, insert, update, delete
  on public.settings, public.rooms, public.menu_items, public.service_requests, public.breakfast_orders,
  public.push_subscriptions
  to service_role;

-- ---------------------------------------------------------------------------
-- Guest functions
-- ---------------------------------------------------------------------------

-- Everything the room page needs, or null when the room does not exist.
create or replace function public.guest_room(p_room int)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where number = p_room;
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'room', jsonb_build_object(
      'number', v_room.number,
      'name', v_room.name,
      'wifi_ssid', v_room.wifi_ssid,
      'wifi_password', v_room.wifi_password,
      'accepting_requests', v_room.accepting_requests
    ),
    'settings', (select to_jsonb(s) - 'id' - 'updated_at' from public.settings s limit 1),
    'menu', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', m.id, 'category', m.category, 'name', m.name, 'description', m.description,
          'price', m.price, 'veg', m.veg
        ) order by m.sort, m.name)
      from public.menu_items m
      where m.available
    ), '[]'::jsonb),
    'requests', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', r.id, 'kind', r.kind, 'message', r.message, 'status', r.status, 'created_at', r.created_at
        ) order by r.created_at desc)
      from public.service_requests r
      where r.room_number = p_room and r.created_at > now() - interval '18 hours'
    ), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', o.id, 'items', o.items, 'total', o.total, 'deliver_at', o.deliver_at,
          'status', o.status, 'created_at', o.created_at
        ) order by o.created_at desc)
      from public.breakfast_orders o
      where o.room_number = p_room and o.created_at > now() - interval '18 hours'
    ), '[]'::jsonb)
  );
end;
$$;

-- Raises: not_found, room_closed, bad_request, too_many.
create or replace function public.guest_request(p_room int, p_kind text, p_message text default '')
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_room public.rooms;
  v_message text := btrim(coalesce(p_message, ''));
  v_id uuid;
begin
  select * into v_room from public.rooms where number = p_room for update;
  if not found then raise exception 'not_found'; end if;
  if not v_room.accepting_requests then raise exception 'room_closed'; end if;
  if p_kind not in ('call_staff', 'towels', 'cleaning', 'water', 'bedding', 'other') then raise exception 'bad_request'; end if;
  if length(v_message) > 500 or (p_kind = 'other' and v_message = '') then raise exception 'bad_request'; end if;

  if (select count(*) from public.service_requests
      where room_number = p_room and created_at > now() - interval '10 minutes') >= 6 then
    raise exception 'too_many';
  end if;

  insert into public.service_requests (room_number, kind, message)
  values (p_room, p_kind, v_message)
  returning id into v_id;

  return jsonb_build_object('id', v_id);
end;
$$;

-- p_items: [{"id": "<menu item uuid>", "qty": 2}, ...]
-- Raises: not_found, room_closed, bad_items, too_many.
create or replace function public.guest_order(
  p_room int,
  p_items jsonb,
  p_note text default '',
  p_deliver_at text default 'As soon as possible'
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_room public.rooms;
  v_note text := btrim(coalesce(p_note, ''));
  v_deliver text := coalesce(nullif(btrim(coalesce(p_deliver_at, '')), ''), 'As soon as possible');
  v_wanted int;
  v_found int;
  v_qty_ok boolean;
  v_lines jsonb;
  v_total numeric;
  v_id uuid;
begin
  select * into v_room from public.rooms where number = p_room for update;
  if not found then raise exception 'not_found'; end if;
  if not v_room.accepting_requests then raise exception 'room_closed'; end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'bad_items';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where jsonb_typeof(e) <> 'object'
       or coalesce(e->>'id', '') !~ '^[0-9a-fA-F-]{36}$'
       or coalesce(e->>'qty', '') !~ '^[0-9]{1,2}$'
  ) then
    raise exception 'bad_items';
  end if;
  if length(v_note) > 500 or length(v_deliver) > 40 then raise exception 'bad_items'; end if;

  if (select count(*) from public.breakfast_orders
      where room_number = p_room and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'too_many';
  end if;

  with wanted as (
    select (e->>'id')::uuid as id, sum((e->>'qty')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1
  ),
  lines as (
    select m.id, m.name, w.qty, m.price, m.sort
    from wanted w
    join public.menu_items m on m.id = w.id and m.available
  )
  select
    (select count(*) from wanted),
    count(*),
    coalesce(bool_and(qty between 1 and 10), false),
    jsonb_agg(jsonb_build_object('item_id', id, 'name', name, 'qty', qty, 'price', price) order by sort, name),
    case when bool_and(price is not null) then sum(price * qty) end
  into v_wanted, v_found, v_qty_ok, v_lines, v_total
  from lines;

  if v_found = 0 or v_found <> v_wanted or not v_qty_ok then
    raise exception 'bad_items';
  end if;

  insert into public.breakfast_orders (room_number, items, total, note, deliver_at)
  values (p_room, v_lines, v_total, v_note, v_deliver)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'total', v_total, 'items', v_lines, 'deliver_at', v_deliver);
end;
$$;

-- ---------------------------------------------------------------------------
-- Staff functions (the app checks the staff PIN session before calling these)
-- ---------------------------------------------------------------------------

-- Rooms, plus requests and orders that are still open or from the last 24 hours.
create or replace function public.staff_board()
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'rooms', coalesce((
      select jsonb_agg(jsonb_build_object('number', number, 'name', name, 'accepting_requests', accepting_requests)
        order by number)
      from public.rooms
    ), '[]'::jsonb),
    'requests', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at desc)
      from public.service_requests r
      where r.status in ('new', 'in_progress') or r.created_at > now() - interval '24 hours'
    ), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(to_jsonb(o) order by o.created_at desc)
      from public.breakfast_orders o
      where o.status in ('new', 'preparing') or o.created_at > now() - interval '24 hours'
    ), '[]'::jsonb)
  );
$$;

create or replace function public.staff_set_request_status(p_id uuid, p_status text)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  if p_status not in ('new', 'in_progress', 'done', 'cancelled') then raise exception 'bad_request'; end if;
  update public.service_requests set status = p_status, updated_at = now() where id = p_id;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('id', p_id, 'status', p_status);
end;
$$;

create or replace function public.staff_set_order_status(p_id uuid, p_status text)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  if p_status not in ('new', 'preparing', 'delivered', 'cancelled') then raise exception 'bad_request'; end if;
  update public.breakfast_orders set status = p_status, updated_at = now() where id = p_id;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('id', p_id, 'status', p_status);
end;
$$;

-- Everything the setup screen edits.
create or replace function public.staff_setup()
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'settings', (select to_jsonb(s) - 'id' from public.settings s limit 1),
    'rooms', coalesce((select jsonb_agg(to_jsonb(r) order by r.number) from public.rooms r), '[]'::jsonb),
    'menu', coalesce((select jsonb_agg(to_jsonb(m) order by m.sort, m.name) from public.menu_items m), '[]'::jsonb)
  );
$$;

drop function if exists public.staff_save_settings(text, text, text, boolean);

create or replace function public.staff_save_settings(
  p_property_name text,
  p_staff_phone text,
  p_breakfast_hours text,
  p_show_prices boolean,
  p_booking_whatsapp text default '',
  p_book_direct_note text default '',
  p_review_url text default ''
)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  insert into public.settings (id, property_name, staff_phone, breakfast_hours, show_prices,
                               booking_whatsapp, book_direct_note, review_url, updated_at)
  values (true, btrim(p_property_name), btrim(coalesce(p_staff_phone, '')), btrim(coalesce(p_breakfast_hours, '')),
          coalesce(p_show_prices, true), btrim(coalesce(p_booking_whatsapp, '')),
          btrim(coalesce(p_book_direct_note, '')), btrim(coalesce(p_review_url, '')), now())
  on conflict (id) do update set
    property_name = excluded.property_name,
    staff_phone = excluded.staff_phone,
    breakfast_hours = excluded.breakfast_hours,
    show_prices = excluded.show_prices,
    booking_whatsapp = excluded.booking_whatsapp,
    book_direct_note = excluded.book_direct_note,
    review_url = excluded.review_url,
    updated_at = now();
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.staff_save_room(
  p_number int,
  p_name text,
  p_wifi_ssid text,
  p_wifi_password text,
  p_accepting_requests boolean
)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  update public.rooms set
    name = btrim(p_name),
    wifi_ssid = btrim(coalesce(p_wifi_ssid, '')),
    wifi_password = coalesce(p_wifi_password, ''),
    accepting_requests = coalesce(p_accepting_requests, true),
    updated_at = now()
  where number = p_number;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('number', p_number);
end;
$$;

-- One network for the whole villa: sets the same Wi-Fi on every room.
create or replace function public.staff_set_wifi_all(p_wifi_ssid text, p_wifi_password text)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_count int;
begin
  update public.rooms set
    wifi_ssid = btrim(coalesce(p_wifi_ssid, '')),
    wifi_password = coalesce(p_wifi_password, ''),
    updated_at = now()
  where true;
  get diagnostics v_count = row_count;
  return jsonb_build_object('rooms', v_count);
end;
$$;

-- p_id null = add a new item.
create or replace function public.staff_save_menu_item(
  p_id uuid,
  p_category text,
  p_name text,
  p_description text,
  p_price numeric,
  p_veg boolean,
  p_available boolean,
  p_sort int
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_id is null then
    insert into public.menu_items (category, name, description, price, veg, available, sort)
    values (coalesce(nullif(btrim(p_category), ''), 'Breakfast'), btrim(p_name), btrim(coalesce(p_description, '')),
            p_price, coalesce(p_veg, true), coalesce(p_available, true), coalesce(p_sort, 0))
    returning id into v_id;
  else
    update public.menu_items set
      category = coalesce(nullif(btrim(p_category), ''), 'Breakfast'),
      name = btrim(p_name),
      description = btrim(coalesce(p_description, '')),
      price = p_price,
      veg = coalesce(p_veg, true),
      available = coalesce(p_available, true),
      sort = coalesce(p_sort, 0)
    where id = p_id
    returning id into v_id;
    if v_id is null then raise exception 'not_found'; end if;
  end if;
  return jsonb_build_object('id', v_id);
end;
$$;

-- Quick on/off from the menu list (e.g. sold out today).
create or replace function public.staff_set_menu_item_available(p_id uuid, p_available boolean)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  update public.menu_items set available = coalesce(p_available, true) where id = p_id;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('id', p_id, 'available', p_available);
end;
$$;

-- Past orders keep their own copy of item names and prices, so deleting is safe.
create or replace function public.staff_delete_menu_item(p_id uuid)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  delete from public.menu_items where id = p_id;
  return jsonb_build_object('id', p_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Staff notifications (Web Push)
-- ---------------------------------------------------------------------------

create or replace function public.staff_push_save(p_endpoint text, p_p256dh text, p_auth text, p_label text default '')
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  insert into public.push_subscriptions (endpoint, p256dh, auth, label)
  values (p_endpoint, p_p256dh, p_auth, left(coalesce(p_label, ''), 120))
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.staff_push_remove(p_endpoint text)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  delete from public.push_subscriptions where endpoint = p_endpoint;
  return jsonb_build_object('ok', true);
end;
$$;

-- Every subscribed phone; the server sends each new request or order to all of them.
create or replace function public.staff_push_list()
returns jsonb
language sql
stable
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb)
  from public.push_subscriptions;
$$;

-- Saves the Hindi translation of a guest's note on a request or breakfast order.
create or replace function public.staff_save_translation(p_type text, p_id uuid, p_text text)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_text text := left(btrim(coalesce(p_text, '')), 1000);
begin
  if p_type = 'request' then
    update public.service_requests set message_hi = v_text where id = p_id;
  elsif p_type = 'order' then
    update public.breakfast_orders set note_hi = v_text where id = p_id;
  else
    raise exception 'bad_request';
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges: only the server's secret key (service_role) may call them.
-- ---------------------------------------------------------------------------

-- Only this app's functions (guest_* and staff_*), so other things in the same project are untouched.
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'guest\_%' or p.proname like 'staff\_%')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
