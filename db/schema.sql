-- Everything lives in its own schema, which Supabase does not expose over its public API.
-- Only the site's server connects here. RLS is on with no policies, as a second lock.
-- Safe to run again: every statement checks before it creates.
create schema if not exists store;

create table if not exists store.settings (
  id boolean primary key default true check (id),
  data jsonb not null
);

create table if not exists store.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null,
  phone text not null default '',
  password_hash text not null,
  role text not null default 'customer' check (role in ('customer', 'staff', 'owner')),
  created_at timestamptz not null default now()
);

create table if not exists store.sessions (
  token_hash text primary key,
  user_id uuid not null references store.users on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on store.sessions (user_id);

create table if not exists store.attempts (
  key text not null,
  at timestamptz not null default now()
);
create index if not exists attempts_key_at_idx on store.attempts (key, at);

create table if not exists store.media (
  id uuid primary key default gen_random_uuid(),
  mime text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists store.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text not null default '',
  category text not null,
  description text not null default '',
  specs jsonb not null default '[]',
  fits jsonb not null default '[]',
  condition text not null default 'new' check (condition in ('new', 'used')),
  battery int check (battery between 1 and 100),
  warranty_months int not null default 0 check (warranty_months >= 0),
  option_label text not null default 'Size',
  mode text not null default 'stock' check (mode in ('stock', 'preorder', 'ask')),
  published boolean not null default true,
  featured boolean not null default false,
  archived boolean not null default false,
  art text not null default 'case',
  images jsonb not null default '[]',
  sold int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists store.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references store.products on delete cascade,
  color text not null default '',
  hex text not null default '#e9eaeb',
  option text not null default '',
  price int not null check (price >= 0),
  compare_at int check (compare_at >= 0),
  cost int check (cost >= 0),
  stock int not null default 0 check (stock >= 0),
  sort int not null default 0,
  unique (product_id, color, option)
);

create table if not exists store.promos (
  code text primary key check (code = upper(code)),
  kind text not null check (kind in ('percent', 'fixed')),
  value int not null check (value > 0 and (kind = 'fixed' or value <= 100)),
  min int not null default 0,
  expires_at timestamptz,
  max_uses int,
  uses int not null default 0,
  active boolean not null default true
);

create sequence if not exists store.order_number start 1001;

create table if not exists store.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default 'IW-' || nextval('store.order_number'),
  key text not null,
  idempotency text not null unique,
  user_id uuid references store.users on delete set null,
  status text not null default 'new' check (status in ('new', 'confirmed', 'out', 'delivered', 'cancelled')),
  history jsonb not null default '[]',
  name text not null,
  phone text not null,
  zone text not null,
  address text not null,
  notes text not null default '',
  payment text not null check (payment in ('cod', 'whish')),
  paid boolean not null default false,
  subtotal int not null,
  discount int not null,
  delivery int,
  total int not null,
  promo text,
  created_at timestamptz not null default now()
);
create index if not exists orders_created_idx on store.orders (created_at desc);
create index if not exists orders_user_idx on store.orders (user_id);

create table if not exists store.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references store.orders on delete cascade,
  product_id uuid references store.products on delete set null,
  variant_id uuid references store.variants on delete set null,
  slug text not null,
  name text not null,
  label text not null,
  art text not null,
  hex text not null,
  image text,
  qty int not null check (qty > 0),
  unit int not null,
  cost int
);
create index if not exists order_items_order_idx on store.order_items (order_id);
create index if not exists order_items_variant_idx on store.order_items (variant_id);

create table if not exists store.requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('repair', 'tradein', 'preorder', 'price', 'restock', 'message')),
  status text not null default 'new' check (status in ('new', 'contacted', 'done')),
  name text not null,
  phone text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists requests_created_idx on store.requests (created_at desc);

create table if not exists store.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references store.products on delete cascade,
  order_id uuid not null references store.orders on delete cascade,
  name text not null,
  rating int not null check (rating between 1 and 5),
  body text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (product_id, order_id)
);

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'store' loop
    execute format('alter table store.%I enable row level security', t);
  end loop;
end $$;
