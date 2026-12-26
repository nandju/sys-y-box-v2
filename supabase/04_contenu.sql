-- SYS'Y BOX EVENTS : textes, bannières, avis, pages d'information et espace utilisé.
-- À lancer APRÈS 01, 02 et 03, dans Supabase > SQL Editor. Peut être relancé sans risque.

-- Textes du site. Seuls les textes modifiés sont enregistrés, les autres gardent leur valeur d'origine.
alter table public.site_settings add column if not exists content jsonb not null default '{}'
  check (jsonb_typeof(content) = 'object');
-- Abonnement Supabase, pour calculer les limites de la jauge.
alter table public.site_settings add column if not exists supabase_plan text not null default 'free'
  check (supabase_plan in ('free', 'pro'));

create table if not exists public.banners (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  message      text not null default '',
  image        text not null,
  button_label text not null,
  button_url   text not null,
  position     integer not null default 0,
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);

create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  detail     text not null default '',
  message    text not null,
  rating     integer check (rating between 1 and 5), -- vide = pas de note
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.pages (
  slug       text primary key check (slug ~ '^[a-z0-9-]{1,60}$'),
  title      text not null,
  body       text not null default '',
  position   integer not null default 0,
  active     boolean not null default false,
  created_at timestamptz not null default now()
);

-- Pages à compléter : elles restent cachées tant qu'elles sont vides ou non publiées.
insert into public.pages (slug, title, position)
select * from (values
  ('a-propos', 'À propos', 1),
  ('questions-frequentes', 'Questions fréquentes', 2),
  ('livraison-et-retours', 'Livraison et retours', 3),
  ('conditions-generales', 'Conditions générales', 4)
) as seed (slug, title, position)
where not exists (select 1 from public.pages);

-- Photos -------------------------------------------------------------------

-- Une photo envoyée sert-elle encore quelque part ?
create or replace function public.photo_is_used(p_name text)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.products p, unnest(p.images) as i (url) where right(i.url, length(p_name) + 1) = '/' || p_name)
      or exists (select 1 from public.popups where right(image, length(p_name) + 1) = '/' || p_name)
      or exists (select 1 from public.banners where right(image, length(p_name) + 1) = '/' || p_name)
      or exists (
        select 1 from public.orders o, jsonb_array_elements(o.items) as l (item)
        where right(l.item ->> 'image', length(p_name) + 1) = '/' || p_name
      );
$$;

-- Photos envoyées depuis plus d'un jour et utilisées nulle part.
create or replace function public.unused_photos()
returns table (name text, size bigint) language sql stable security definer set search_path = '' as $$
  select o.name, coalesce((o.metadata ->> 'size')::bigint, 0)
  from storage.objects o
  where o.bucket_id = 'photos'
    and o.created_at < now() - interval '1 day'
    and not public.photo_is_used(o.name)
  order by o.created_at
  limit 500;
$$;

-- Espace utilisé, en octets.
create or replace function public.storage_usage()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'database', pg_database_size(current_database()),
    'files', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'file_count', (select count(*) from storage.objects),
    'plan', coalesce((select supabase_plan from public.site_settings where id = 1), 'free')
  );
$$;

-- Sécurité : seul le serveur du site a accès --------------------------------

alter table public.banners enable row level security;
alter table public.reviews enable row level security;
alter table public.pages   enable row level security;

revoke all on public.banners, public.reviews, public.pages from anon, authenticated;
grant select, insert, update, delete on public.banners, public.reviews, public.pages to service_role;

revoke all on function public.photo_is_used(text), public.unused_photos(), public.storage_usage()
  from public, anon, authenticated;
grant execute on function public.photo_is_used(text), public.unused_photos(), public.storage_usage()
  to service_role;
