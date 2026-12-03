-- Stores only the Mercado Pago customer identifier. Card data remains with Mercado Pago.
create table if not exists public.customer_payment_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mercadopago_customer_id text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_payment_profiles enable row level security;
revoke all on public.customer_payment_profiles from anon, authenticated;
grant all on public.customer_payment_profiles to service_role;

-- Checkout details are encrypted by the application before they reach this table.
create table if not exists public.customer_checkout_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  encrypted_profile text not null,
  updated_at timestamptz not null default now()
);

alter table public.customer_checkout_profiles enable row level security;
revoke all on public.customer_checkout_profiles from anon, authenticated;
grant all on public.customer_checkout_profiles to service_role;
