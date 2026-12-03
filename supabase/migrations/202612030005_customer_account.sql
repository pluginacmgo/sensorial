-- Customer owned order history, saved addresses and durable store preferences.
alter table public.orders add column if not exists customer_id uuid references public.profiles(id) on delete set null;
alter table public.shipments add column if not exists tracking_url text;

create index if not exists orders_customer_created_idx on public.orders (customer_id, created_at desc);
create index if not exists shipments_order_created_idx on public.shipments (order_id, created_at desc);

-- Verified email ownership allows older guest orders to appear in the account.
update public.orders o set customer_id = u.id
from auth.users u
where o.customer_id is null and lower(o.customer_email) = lower(u.email) and u.email_confirmed_at is not null
  and (select count(*) from auth.users matching where lower(matching.email) = lower(o.customer_email) and matching.email_confirmed_at is not null) = 1;

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Casa' check (char_length(label) between 1 and 40),
  encrypted_address text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customer_addresses_user_idx on public.customer_addresses(user_id, is_default desc, updated_at desc);
create unique index if not exists customer_addresses_one_default_idx on public.customer_addresses(user_id) where is_default;
alter table public.customer_addresses enable row level security;
revoke all on public.customer_addresses from anon, authenticated;
grant all on public.customer_addresses to service_role;

create table if not exists public.customer_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  favorite_slugs text[] not null default '{}',
  cart_items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(cart_items) = 'array')
);
alter table public.customer_preferences enable row level security;
revoke all on public.customer_preferences from anon, authenticated;
grant all on public.customer_preferences to service_role;

drop trigger if exists set_updated_at on public.customer_addresses;
create trigger set_updated_at before update on public.customer_addresses for each row execute procedure public.set_updated_at();
