-- SYS'Y BOX EVENTS : tableau de bord /admin.
-- À lancer APRÈS 01_commandes.sql, dans Supabase > SQL Editor. Peut être relancé sans risque.

-- Essais de connexion ratés, pour bloquer ceux qui devinent les mots de passe.
create table if not exists public.login_failures (
  id         bigint generated always as identity primary key,
  ip         text not null,
  created_at timestamptz not null default now()
);

create index if not exists login_failures_ip_idx on public.login_failures (ip, created_at desc);

alter table public.login_failures enable row level security;
revoke all on public.login_failures from anon, authenticated;
grant select, insert, delete on public.login_failures to service_role;

-- Chiffres affichés en haut du tableau de bord (la Côte d'Ivoire est à l'heure UTC).
create or replace function public.admin_stats()
returns json language sql stable set search_path = '' as $$
  select json_build_object(
    'new_orders',   (select count(*) from public.orders where status = 'nouvelle'),
    'in_progress',  (select count(*) from public.orders where status in ('confirmee', 'preparation', 'livraison')),
    'month_orders', (select count(*) from public.orders
                      where status <> 'annulee' and created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'),
    'month_total',  (select coalesce(sum(total), 0) from public.orders
                      where status <> 'annulee' and created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'),
    'new_requests', (select count(*) from public.special_requests where status = 'nouvelle')
  );
$$;

revoke all on function public.admin_stats() from public, anon, authenticated;
grant execute on function public.admin_stats() to service_role;
