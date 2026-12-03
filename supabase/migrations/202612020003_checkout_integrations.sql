-- Checkout settings are accessed only by server routes using the Supabase secret key.
alter table public.products add column if not exists display_color text not null default '#d8f16a' check (display_color ~ '^#[0-9A-Fa-f]{6}$');
alter table public.products add column if not exists display_art text not null default 'orb' check (display_art in ('orb','flower','cube','wave','shell','loop'));
grant select (display_color, display_art) on public.products to anon;

create table if not exists public.integration_settings (
  id boolean primary key default true check (id),
  public_config jsonb not null default '{}'::jsonb,
  encrypted_secrets text,
  updated_at timestamptz not null default now()
);

alter table public.integration_settings enable row level security;
revoke all on public.integration_settings from anon, authenticated;
grant all on public.integration_settings to service_role;

insert into public.integration_settings (id, public_config)
values (true, '{"enabled":false,"environment":"test","card_enabled":true,"pix_enabled":true,"three_ds_enabled":true,"pix_discount_enabled":false,"pix_discount_percent":0,"max_installments":12,"shipping_enabled":false,"shipping_environment":"sandbox","shipping_origin_cep":"","store_support_email":"","melhor_redirect_uri":""}'::jsonb)
on conflict (id) do nothing;

alter table public.orders add column if not exists payment_method text;
alter table public.orders add column if not exists payment_provider_order_id text unique;
alter table public.orders add column if not exists checkout_public_token uuid unique default gen_random_uuid();
alter table public.orders add column if not exists pix_discount_cents integer not null default 0 check (pix_discount_cents >= 0);
alter table public.orders add column if not exists shipping_service_id text;
alter table public.orders add column if not exists shipping_service_name text;
alter table public.orders add column if not exists shipping_eta_days integer;
alter table public.orders add column if not exists shipping_destination_cep text;
alter table public.orders add column if not exists shipping_address jsonb not null default '{}'::jsonb;
alter table public.orders add column if not exists idempotency_key uuid unique;
alter table public.orders add column if not exists stock_reserved boolean not null default false;
alter table public.orders add column if not exists stock_released boolean not null default false;
alter table public.order_items add column if not exists color_name text not null default 'Padrão';

do $$ declare c record; begin
  for c in select conname from pg_constraint
    where conrelid = 'public.orders'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%total_cents = subtotal_cents + shipping_cents%'
  loop execute format('alter table public.orders drop constraint %I', c.conname); end loop;
end $$;
alter table public.orders drop constraint if exists orders_total_matches_checkout;
alter table public.orders add constraint orders_total_matches_checkout
  check (total_cents = subtotal_cents + shipping_cents - pix_discount_cents);

create table if not exists public.checkout_shipping_quotes (
  id uuid primary key default gen_random_uuid(),
  cart_fingerprint text not null,
  destination_cep text not null,
  service_id text not null,
  service_name text not null,
  shipping_cents integer not null check (shipping_cents >= 0),
  eta_days integer,
  item_snapshot jsonb not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.checkout_shipping_quotes enable row level security;
revoke all on public.checkout_shipping_quotes from anon, authenticated;
grant all on public.checkout_shipping_quotes to service_role;

create or replace function public.reserve_order_stock(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare item record;
begin
  if not exists (select 1 from public.orders where id = p_order_id and not stock_reserved) then
    raise exception 'Order stock already reserved or order not found';
  end if;
  for item in select product_id, quantity from public.order_items where order_id = p_order_id and product_id is not null loop
    update public.product_specs set stock_quantity = stock_quantity - item.quantity, updated_at = now()
      where product_id = item.product_id and stock_quantity >= item.quantity;
    if not found then raise exception 'Insufficient stock'; end if;
  end loop;
  update public.orders set stock_reserved = true, stock_released = false where id = p_order_id;
end;
$$;
revoke all on function public.reserve_order_stock(uuid) from public, anon, authenticated;
grant execute on function public.reserve_order_stock(uuid) to service_role;

create or replace function public.release_order_stock(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare item record;
begin
  update public.orders set stock_released = true where id = p_order_id and stock_reserved and not stock_released and payment_status in ('failed', 'cancelled');
  if not found then return; end if;
  for item in select product_id, quantity from public.order_items where order_id = p_order_id and product_id is not null loop
    update public.product_specs set stock_quantity = stock_quantity + item.quantity, updated_at = now() where product_id = item.product_id;
  end loop;
end;
$$;
revoke all on function public.release_order_stock(uuid) from public, anon, authenticated;
grant execute on function public.release_order_stock(uuid) to service_role;
