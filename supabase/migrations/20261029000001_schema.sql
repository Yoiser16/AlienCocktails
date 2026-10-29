-- Alien Ice Cocktails · esquema base
-- Dinero en COP enteros. Fechas en timestamptz; la lógica de horario usa America/Bogota.

create extension if not exists pgcrypto;

create type public.order_mode as enum ('delivery', 'pickup', 'table');
create type public.order_status as enum (
  'received', 'preparing', 'ready', 'on_the_way', 'delivered', 'rejected', 'cancelled'
);
create type public.payment_method as enum ('cash', 'transfer', 'wompi');
create type public.payment_status as enum (
  'pending', 'pending_verification', 'paid', 'failed', 'refunded'
);
create type public.staff_role as enum ('admin', 'bar');

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ───────────────────────────── Catálogo ─────────────────────────────

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  description text,
  sort        int  not null default 0,
  active      boolean not null default true
);

create table public.products (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid not null references public.categories (id) on delete restrict,
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name             text not null,
  description      text,
  image_path       text,
  contains_alcohol boolean not null default true,
  liquor_note      text,
  accent_hex       text check (accent_hex ~ '^#[0-9A-Fa-f]{6}$'),
  modes            public.order_mode[] not null default '{delivery,pickup,table}',
  configurable     boolean not null default false,
  featured         boolean not null default false,
  available        boolean not null default true,
  active           boolean not null default true,
  sort             int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (cardinality(modes) > 0)
);
create index on public.products (category_id, sort);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

create table public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name       text not null,
  size_oz    numeric(5, 1),
  price      int not null check (price >= 0),
  available  boolean not null default true,
  sort       int not null default 0
);
create index on public.product_variants (product_id, sort);

create table public.option_groups (
  id               uuid primary key default gen_random_uuid(),
  product_id       uuid not null references public.products (id) on delete cascade,
  name             text not null,
  min_select       int not null default 0 check (min_select >= 0),
  max_select       int not null default 1 check (max_select >= 1),
  free_quantity    int not null default 0 check (free_quantity >= 0),
  extra_unit_price int not null default 0 check (extra_unit_price >= 0),
  allow_repeat     boolean not null default false,
  sort             int not null default 0,
  check (min_select <= max_select)
);
create index on public.option_groups (product_id, sort);

create table public.options (
  id               uuid primary key default gen_random_uuid(),
  group_id         uuid not null references public.option_groups (id) on delete cascade,
  name             text not null,
  description      text,
  price_delta      int not null default 0 check (price_delta >= 0),
  color_hex        text check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  contains_alcohol boolean not null default false,
  available        boolean not null default true,
  sort             int not null default 0
);
create index on public.options (group_id, sort);

create table public.promotions (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  description  text,
  type         text not null check (type in ('bogo')),
  weekdays     smallint[] not null check (weekdays <@ '{0,1,2,3,4,5,6}'),
  category_ids uuid[] not null default '{}',
  variant_ids  uuid[],
  active       boolean not null default true,
  starts_on    date,
  ends_on      date
);

-- ───────────────────────────── Operación ─────────────────────────────

create table public.settings (
  id                    boolean primary key default true check (id),
  business_name         text not null default 'Alien Ice Cocktails',
  whatsapp              text not null,
  instagram             text not null default 'somoscomunidadalien',
  address               text not null,
  transfer_accounts     jsonb not null default '[]',
  prep_minutes          int not null default 15 check (prep_minutes between 1 and 180),
  ordering_enabled      boolean not null default true,
  warn_after_minutes    int not null default 10,
  danger_after_minutes  int not null default 20,
  updated_at            timestamptz not null default now()
);
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

create table public.business_hours (
  id      uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 0 and 6),
  opens   time not null,
  closes  time not null
);

create table public.closures (
  date   date primary key,
  reason text
);

create table public.delivery_zones (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  neighborhoods text[] not null default '{}',
  fee           int not null check (fee >= 0),
  min_order     int not null default 0 check (min_order >= 0),
  eta_minutes   int not null default 40,
  active        boolean not null default true,
  sort          int not null default 0
);

create table public.dining_tables (
  id            uuid primary key default gen_random_uuid(),
  number        int not null unique check (number > 0),
  label         text,
  token_version int not null default 1,
  active        boolean not null default true
);

-- ───────────────────────────── Personal ─────────────────────────────

create table public.staff_members (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  role                public.staff_role not null,
  -- Hash argon2id del PIN de barra (4 dígitos).
  pin_hash            text,
  -- Solo los administradores inician sesión con correo en Supabase Auth.
  auth_user_id        uuid unique references auth.users (id) on delete set null,
  active              boolean not null default true,
  failed_pin_attempts int not null default 0,
  locked_until        timestamptz,
  created_at          timestamptz not null default now()
);

-- Tablets de barra vinculadas: cada una es un usuario de Supabase Auth.
create table public.devices (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  linked_by    uuid references public.staff_members (id) on delete set null,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz,
  revoked_at   timestamptz
);

-- ───────────────────────────── Pedidos ─────────────────────────────

create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  number            bigint generated always as identity (start with 1001) unique,
  public_token      text not null unique default encode(gen_random_bytes(16), 'hex'),
  mode              public.order_mode not null,
  status            public.order_status not null default 'received',
  table_id          uuid references public.dining_tables (id) on delete set null,
  customer_name     text,
  phone             text,
  address           text,
  neighborhood      text,
  address_reference text,
  zone_id           uuid references public.delivery_zones (id) on delete set null,
  pickup_at         timestamptz,
  notes             text check (char_length(notes) <= 280),
  subtotal          int not null check (subtotal >= 0),
  discount          int not null default 0 check (discount >= 0),
  delivery_fee      int not null default 0 check (delivery_fee >= 0),
  total             int not null check (total >= 0),
  payment_method    public.payment_method not null,
  payment_status    public.payment_status not null default 'pending',
  cash_tendered     int check (cash_tendered >= 0),
  status_reason     text,
  ip_hash           text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (total = subtotal - discount + delivery_fee),
  check (mode <> 'table' or table_id is not null),
  check (mode <> 'delivery' or (address is not null and zone_id is not null and phone is not null)),
  check (mode <> 'pickup' or phone is not null)
);
create index on public.orders (status, created_at desc);
create index on public.orders (created_at desc);
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  variant_id   uuid references public.product_variants (id) on delete set null,
  category_id  uuid references public.categories (id) on delete set null,
  product_name text not null,
  variant_name text not null,
  quantity     int not null check (quantity > 0),
  base_price   int not null check (base_price >= 0),
  unit_price   int not null check (unit_price >= 0),
  line_total   int not null check (line_total >= 0),
  sort         int not null default 0
);
create index on public.order_items (order_id);

create table public.order_item_options (
  id            uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  option_id     uuid references public.options (id) on delete set null,
  group_name    text not null,
  option_name   text not null,
  quantity      int not null check (quantity > 0),
  charge        int not null check (charge >= 0)
);
create index on public.order_item_options (order_item_id);

create table public.order_promotions (
  order_id     uuid not null references public.orders (id) on delete cascade,
  promotion_id uuid references public.promotions (id) on delete set null,
  name         text not null,
  discount     int not null check (discount > 0)
);
create index on public.order_promotions (order_id);

create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status   public.order_status not null,
  staff_id    uuid references public.staff_members (id) on delete set null,
  reason      text,
  created_at  timestamptz not null default now()
);
create index on public.order_events (order_id, created_at);

create table public.payments (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  method           public.payment_method not null,
  status           public.payment_status not null default 'pending',
  amount           int not null check (amount >= 0),
  reference        text,
  proof_path       text,
  provider_payload jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on public.payments (order_id);
create trigger payments_touch before update on public.payments
  for each row execute function public.touch_updated_at();

-- ───────────────────────────── Rate limiting ─────────────────────────────

create table public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  count        int not null default 1,
  primary key (key, window_start)
);

-- Ventana fija atómica. Devuelve true si la petición está permitida.
create or replace function public.hit_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_count int;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  -- Limpieza oportunista de ventanas viejas.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_max;
end $$;

revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;

-- ───────────────────────────── RLS ─────────────────────────────
-- Todo se escribe desde el servidor con la service role tras verificar la autorización.
-- El público solo lee el catálogo activo y la información operativa.

alter table public.categories        enable row level security;
alter table public.products          enable row level security;
alter table public.product_variants  enable row level security;
alter table public.option_groups     enable row level security;
alter table public.options           enable row level security;
alter table public.promotions        enable row level security;
alter table public.settings          enable row level security;
alter table public.business_hours    enable row level security;
alter table public.closures          enable row level security;
alter table public.delivery_zones    enable row level security;
alter table public.dining_tables     enable row level security;
alter table public.staff_members     enable row level security;
alter table public.devices           enable row level security;
alter table public.orders            enable row level security;
alter table public.order_items       enable row level security;
alter table public.order_item_options enable row level security;
alter table public.order_promotions  enable row level security;
alter table public.order_events      enable row level security;
alter table public.payments          enable row level security;
alter table public.rate_limits       enable row level security;

create policy "catálogo público" on public.categories for select using (active);
create policy "catálogo público" on public.products for select using (active);
create policy "catálogo público" on public.product_variants for select using (
  exists (select 1 from public.products p where p.id = product_id and p.active)
);
create policy "catálogo público" on public.option_groups for select using (
  exists (select 1 from public.products p where p.id = product_id and p.active)
);
create policy "catálogo público" on public.options for select using (true);
create policy "promos públicas" on public.promotions for select using (active);
create policy "operación pública" on public.business_hours for select using (true);
create policy "operación pública" on public.closures for select using (true);
create policy "operación pública" on public.delivery_zones for select using (active);

-- ───────────────────────────── Realtime ─────────────────────────────
-- La barra escucha el tema privado "kitchen" (solo dispositivos vinculados y admins).
-- El cliente escucha "order:<public_token>" (token de 128 bits, imposible de adivinar).
-- Los mensajes no llevan datos personales: solo id, número y estado.

create or replace function public.is_staff_session() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.devices d
    where d.auth_user_id = (select auth.uid()) and d.revoked_at is null
  ) or exists (
    select 1 from public.staff_members s
    where s.auth_user_id = (select auth.uid()) and s.active and s.role = 'admin'
  );
$$;

create policy "barra escucha cocina" on realtime.messages for select to authenticated using (
  (select realtime.topic()) = 'kitchen' and public.is_staff_session()
);

create or replace function public.broadcast_order_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status
     or new.payment_status is distinct from old.payment_status then
    perform realtime.send(
      jsonb_build_object('id', new.id, 'number', new.number, 'status', new.status, 'mode', new.mode),
      case when tg_op = 'INSERT' then 'order_created' else 'order_updated' end,
      'kitchen',
      true
    );
    perform realtime.send(
      jsonb_build_object('status', new.status, 'reason', new.status_reason, 'at', now()),
      'status',
      'order:' || new.public_token,
      false
    );
  end if;
  return new;
end $$;

create trigger orders_broadcast after insert or update on public.orders
  for each row execute function public.broadcast_order_change();

-- ───────────────────────────── Storage ─────────────────────────────
-- Comprobantes de transferencia: bucket privado; solo el servidor sube y firma URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, '{image/jpeg,image/png,image/webp,image/heic}')
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu', 'menu', true, 2097152, '{image/avif,image/webp,image/jpeg,image/png}')
on conflict (id) do nothing;
