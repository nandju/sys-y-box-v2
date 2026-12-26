-- SYS'Y BOX EVENTS : commandes, demandes spéciales et réglages du site.
-- À coller dans Supabase > SQL Editor, puis "Run". Peut être relancé sans risque.

create table if not exists public.site_settings (
  id              integer primary key default 1 check (id = 1),
  whatsapp_number text not null default '',
  instagram_url   text not null default '',
  facebook_url    text not null default '',
  updated_at      timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid not null unique, -- évite les doublons si le client clique deux fois
  order_number     text not null unique,
  customer_name    text not null,
  customer_phone   text not null,
  customer_address text not null,
  notes            text not null default '',
  items            jsonb not null check (jsonb_typeof(items) = 'array'),
  total            integer not null check (total >= 0),
  status           text not null default 'nouvelle'
    check (status in ('nouvelle', 'confirmee', 'preparation', 'livraison', 'livree', 'annulee')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_phone_idx on public.orders (customer_phone, created_at desc);

create table if not exists public.special_requests (
  id             uuid primary key default gen_random_uuid(),
  request_id     uuid not null unique,
  customer_name  text not null,
  customer_phone text not null,
  answers        jsonb not null check (jsonb_typeof(answers) = 'object'),
  status         text not null default 'nouvelle'
    check (status in ('nouvelle', 'contactee', 'terminee', 'annulee')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists special_requests_created_at_idx on public.special_requests (created_at desc);
create index if not exists special_requests_phone_idx on public.special_requests (customer_phone, created_at desc);

-- Date de modification automatique
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();
drop trigger if exists special_requests_updated_at on public.special_requests;
create trigger special_requests_updated_at before update on public.special_requests
  for each row execute function public.set_updated_at();

-- Sécurité : personne ne lit ces données depuis un navigateur.
-- Seul le serveur du site, avec la clé secrète, y a accès.
alter table public.site_settings    enable row level security;
alter table public.orders           enable row level security;
alter table public.special_requests enable row level security;

revoke all on public.site_settings, public.orders, public.special_requests from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete
  on public.site_settings, public.orders, public.special_requests to service_role;
