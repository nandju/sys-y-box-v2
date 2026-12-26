-- SYS'Y BOX EVENTS : produits, stock, ventes éclair, codes promo et pop-up.
-- À lancer APRÈS 01 et 02, dans Supabase > SQL Editor. Peut être relancé sans risque.

-- 1. Tables ---------------------------------------------------------------

create table if not exists public.categories (
  id       text primary key,
  name     text not null,
  position integer not null default 0
);

create table if not exists public.products (
  id             text primary key,
  name           text not null,
  tagline        text not null default '',
  description    text not null default '',
  price          integer not null check (price > 0),
  original_price integer check (original_price is null or original_price > price),
  images         text[] not null default '{}',
  sizes          text[] not null default '{Standard}' check (cardinality(sizes) > 0),
  details        text not null default '',
  how_to_use     text not null default '',
  ingredients    text not null default '',
  delivery       text not null default '',
  badge          text not null default '',
  category_id    text not null references public.categories (id) on update cascade,
  stock          integer check (stock is null or stock >= 0), -- vide = stock non suivi
  active         boolean not null default true,
  position       integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category_id);

create table if not exists public.flash_sales (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.flash_sale_items (
  sale_id    uuid not null references public.flash_sales (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  price      integer not null check (price > 0),
  primary key (sale_id, product_id)
);

create index if not exists flash_sale_items_product_idx on public.flash_sale_items (product_id);

create table if not exists public.promo_codes (
  code       text primary key check (code ~ '^[A-Z0-9-]{3,30}$'),
  kind       text not null check (kind in ('percent', 'amount')),
  value      integer not null check (value > 0),
  min_total  integer not null default 0 check (min_total >= 0),
  max_uses   integer check (max_uses is null or max_uses > 0),
  uses       integer not null default 0 check (uses >= 0),
  starts_at  timestamptz,
  ends_at    timestamptz,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100),
  check (starts_at is null or ends_at is null or ends_at > starts_at)
);

create table if not exists public.popups (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  message      text not null default '',
  image        text not null default '',
  button_label text not null default '',
  button_url   text not null default '',
  promo_code   text references public.promo_codes (code) on delete set null,
  starts_at    timestamptz,
  ends_at      timestamptz,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  check (starts_at is null or ends_at is null or ends_at > starts_at)
);

alter table public.orders add column if not exists subtotal   integer;
alter table public.orders add column if not exists discount   integer not null default 0;
alter table public.orders add column if not exists promo_code text;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- 2. Prix d'une commande --------------------------------------------------
-- Les erreurs SY001 sont des messages que le site peut montrer au client.

create or replace function public.quote_order(p_items jsonb, p_code text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_entry    record;
  v_product  public.products;
  v_price    integer;
  v_lines    jsonb := '[]';
  v_subtotal bigint := 0;
  v_discount bigint := 0;
  v_code     text := upper(trim(coalesce(p_code, '')));
  v_promo    public.promo_codes;
  v_name     text;
begin
  for v_entry in
    select e.item ->> 'id' as id, e.item ->> 'size' as size, (e.item ->> 'quantity')::integer as quantity
    from jsonb_array_elements(p_items) with ordinality as e (item, rank)
    order by e.rank
  loop
    select * into v_product from public.products where id = v_entry.id and active;
    if not found then
      raise exception using errcode = 'SY001', message = 'Un article de votre panier n''est plus disponible.';
    end if;
    if v_entry.size is null or v_entry.size <> all (v_product.sizes) then
      raise exception using errcode = 'SY001',
        message = v_product.name || ' : la taille choisie n''est plus disponible.';
    end if;

    select least(v_product.price, min(i.price)) into v_price
    from public.flash_sale_items i
    join public.flash_sales s on s.id = i.sale_id
    where i.product_id = v_product.id and s.active and s.starts_at <= now() and s.ends_at > now();

    v_subtotal := v_subtotal + v_price::bigint * v_entry.quantity;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'name', v_product.name,
      'size', v_entry.size,
      'price', v_price,
      'quantity', v_entry.quantity,
      'image', coalesce(v_product.images[1], ''),
      'stock_tracked', v_product.stock is not null
    );
  end loop;

  -- Le stock est commun à toutes les tailles d'un produit.
  select p.name into v_name
  from public.products p
  join (
    select l ->> 'product_id' as id, sum((l ->> 'quantity')::integer) as quantity
    from jsonb_array_elements(v_lines) l group by 1
  ) wanted on wanted.id = p.id
  where p.stock < wanted.quantity
  limit 1;
  if v_name is not null then
    raise exception using errcode = 'SY001',
      message = v_name || ' : il n''en reste pas assez en stock. Diminuez la quantité.';
  end if;

  if v_code <> '' then
    select * into v_promo from public.promo_codes
    where code = v_code and active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now());
    if not found then
      raise exception using errcode = 'SY001', message = 'Ce code promo n''existe pas ou n''est plus valable.';
    end if;
    if v_promo.uses >= v_promo.max_uses then
      raise exception using errcode = 'SY001', message = 'Ce code promo a déjà été utilisé au maximum.';
    end if;
    if v_subtotal < v_promo.min_total then
      raise exception using errcode = 'SY001',
        message = 'Ce code promo est valable à partir de ' || v_promo.min_total || ' FCFA d''achat.';
    end if;
    v_discount := case v_promo.kind
      when 'percent' then v_subtotal * v_promo.value / 100
      else least(v_promo.value, v_subtotal)
    end;
  end if;

  if v_subtotal > 2000000000 then
    raise exception using errcode = 'SY001', message = 'Commande trop importante. Contactez-nous directement.';
  end if;

  return jsonb_build_object(
    'items', v_lines, 'subtotal', v_subtotal, 'discount', v_discount,
    'total', v_subtotal - v_discount, 'promo_code', nullif(v_code, '')
  );
end;
$$;

-- 3. Stock ----------------------------------------------------------------

-- p_direction : -1 pour retirer du stock, 1 pour remettre.
create or replace function public.move_stock(p_items jsonb, p_direction integer)
returns void language plpgsql set search_path = '' as $$
begin
  update public.products p
  set stock = p.stock + p_direction * moved.quantity
  from (
    select l ->> 'product_id' as id, sum((l ->> 'quantity')::integer) as quantity
    from jsonb_array_elements(p_items) l
    where (l ->> 'stock_tracked')::boolean
    group by 1
  ) moved
  where p.id = moved.id and p.stock is not null;
exception when check_violation then
  raise exception using errcode = 'SY001', message = 'Stock insuffisant pour cette commande.';
end;
$$;

-- 4. Commandes ------------------------------------------------------------

create or replace function public.place_order(
  p_request_id uuid, p_order_number text, p_name text, p_phone text, p_address text,
  p_notes text, p_items jsonb, p_code text, p_expected_total integer
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_quote jsonb;
  v_total integer;
begin
  -- Verrous : deux clients ne peuvent pas prendre le même dernier article.
  perform 1 from public.products
  where id in (select l ->> 'id' from jsonb_array_elements(p_items) l)
  order by id for update;
  perform 1 from public.promo_codes where code = upper(trim(coalesce(p_code, ''))) for update;

  v_quote := public.quote_order(p_items, p_code);
  v_total := (v_quote ->> 'total')::integer;

  -- Le client doit toujours valider le montant exact.
  if v_total <> p_expected_total then
    raise exception using errcode = 'SY002', message = v_total::text;
  end if;

  insert into public.orders (
    request_id, order_number, customer_name, customer_phone, customer_address, notes,
    items, subtotal, discount, promo_code, total
  ) values (
    p_request_id, p_order_number, p_name, p_phone, p_address, p_notes,
    v_quote -> 'items', (v_quote ->> 'subtotal')::integer, (v_quote ->> 'discount')::integer,
    v_quote ->> 'promo_code', v_total
  );

  perform public.move_stock(v_quote -> 'items', -1);
  update public.promo_codes set uses = uses + 1 where code = v_quote ->> 'promo_code';

  return jsonb_build_object('order_number', p_order_number, 'total', v_total);
end;
$$;

-- Annuler une commande remet les articles en stock ; la réactiver les retire à nouveau.
create or replace function public.set_order_status(p_id uuid, p_status text)
returns void language plpgsql set search_path = '' as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_id for update;
  if not found then
    raise exception using errcode = 'SY001', message = 'Cette commande n''existe plus.';
  end if;

  if v_order.status <> 'annulee' and p_status = 'annulee' then
    perform public.move_stock(v_order.items, 1);
    update public.promo_codes set uses = greatest(uses - 1, 0) where code = v_order.promo_code;
  elsif v_order.status = 'annulee' and p_status <> 'annulee' then
    perform public.move_stock(v_order.items, -1);
    update public.promo_codes set uses = uses + 1 where code = v_order.promo_code;
  end if;

  update public.orders set status = p_status where id = p_id;
end;
$$;

-- Supprimer une commande non livrée remet aussi ses articles en stock.
create or replace function public.delete_order(p_id uuid)
returns void language plpgsql set search_path = '' as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_id for update;
  if not found then return; end if;
  if v_order.status not in ('annulee', 'livree') then
    perform public.set_order_status(p_id, 'annulee');
  end if;
  delete from public.orders where id = p_id;
end;
$$;

-- 5. Enregistrement d'une vente éclair et de ses produits, en une seule fois

create or replace function public.save_flash_sale(
  p_id uuid, p_title text, p_starts_at timestamptz, p_ends_at timestamptz, p_active boolean, p_items jsonb
)
returns void language plpgsql set search_path = '' as $$
declare
  v_id   uuid := p_id;
  v_name text;
begin
  select p.name into v_name
  from jsonb_to_recordset(p_items) as i (product_id text, price integer)
  join public.products p on p.id = i.product_id
  where i.price >= p.price limit 1;
  if v_name is not null then
    raise exception using errcode = 'SY001',
      message = v_name || ' : le prix éclair doit être plus bas que le prix normal.';
  end if;

  if v_id is null then
    insert into public.flash_sales (title, starts_at, ends_at, active)
    values (p_title, p_starts_at, p_ends_at, p_active) returning id into v_id;
  else
    update public.flash_sales
    set title = p_title, starts_at = p_starts_at, ends_at = p_ends_at, active = p_active
    where id = v_id;
    if not found then
      raise exception using errcode = 'SY001', message = 'Cette vente éclair n''existe plus.';
    end if;
    delete from public.flash_sale_items where sale_id = v_id;
  end if;

  insert into public.flash_sale_items (sale_id, product_id, price)
  select v_id, i.product_id, i.price
  from jsonb_to_recordset(p_items) as i (product_id text, price integer);
end;
$$;

-- 6. Sécurité : seul le serveur du site a accès ---------------------------

alter table public.categories       enable row level security;
alter table public.products         enable row level security;
alter table public.flash_sales      enable row level security;
alter table public.flash_sale_items enable row level security;
alter table public.promo_codes      enable row level security;
alter table public.popups           enable row level security;

revoke all on public.categories, public.products, public.flash_sales, public.flash_sale_items,
  public.promo_codes, public.popups from anon, authenticated;
grant select, insert, update, delete on public.categories, public.products, public.flash_sales,
  public.flash_sale_items, public.promo_codes, public.popups to service_role;

revoke all on function
  public.quote_order(jsonb, text),
  public.move_stock(jsonb, integer),
  public.place_order(uuid, text, text, text, text, text, jsonb, text, integer),
  public.set_order_status(uuid, text),
  public.delete_order(uuid),
  public.save_flash_sale(uuid, text, timestamptz, timestamptz, boolean, jsonb)
  from public, anon, authenticated;
grant execute on function
  public.quote_order(jsonb, text),
  public.move_stock(jsonb, integer),
  public.place_order(uuid, text, text, text, text, text, jsonb, text, integer),
  public.set_order_status(uuid, text),
  public.delete_order(uuid),
  public.save_flash_sale(uuid, text, timestamptz, timestamptz, boolean, jsonb)
  to service_role;

-- 7. Dossier des photos : lecture publique, envoi réservé au serveur ------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- 8. Catalogue actuel, copié seulement si la table est vide ---------------

insert into public.categories (id, name, position)
select * from (values
  ('femme', 'Femme', 1),
  ('homme', 'Homme', 2),
  ('bouquets', 'Bouquets Argent', 3)
) as seed (id, name, position)
where not exists (select 1 from public.categories);

insert into public.products (id, name, tagline, description, price, original_price, images, sizes,
  details, how_to_use, ingredients, delivery, badge, category_id, position)
select * from (values
  ('femme-1', 'Box Femme Élégance', 'Collection exclusive pour les moments spéciaux', 'Box personnalisée pour célébrer vos moments les plus précieux avec style et raffinement.', 25000, null::integer, array['/image/shop/catalogue-femme/IMG_2287.JPG'], array['Standard', 'Premium'], 'Cette box exclusive contient une sélection de produits soigneusement choisis pour créer une expérience mémorable. Parfaite pour les anniversaires, les événements spéciaux ou simplement pour vous faire plaisir.', 'Chaque produit est emballé avec soin et livré dans notre packaging élégant. Les instructions d''utilisation sont incluses dans chaque box.', 'Produits sélectionnés selon vos préférences et l''occasion. Tous nos produits sont de haute qualité.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', 'Meilleure vente', 'femme', 1),
  ('femme-2', 'Coffret Femme Premium', 'Set de luxe pour célébrer en beauté', 'Notre collection premium pour les femmes qui exigent l''excellence pour leurs événements.', 35000, null::integer, array['/image/shop/catalogue-femme/IMG_2288.JPG'], array['Standard', 'Deluxe'], 'Le coffret premium inclut des articles de luxe personnalisables selon vos besoins. Idéal pour les grandes occasions et les célébrations importantes.', 'Personnalisation complète disponible. Contactez-nous pour discuter de vos préférences.', 'Produits premium personnalisables. Qualité garantie.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', '', 'femme', 2),
  ('femme-3', 'Box Femme Romantique', 'Création délicate pour les âmes romantiques', 'Une box pensée pour les moments romantiques et les déclarations d''amour.', 28000, null::integer, array['/image/shop/catalogue-femme/IMG_2289.JPG'], array['Standard', 'Premium'], 'La box romantique contient des éléments soigneusement choisis pour créer une ambiance romantique inoubliable. Parfaite pour les anniversaires de rencontre ou les occasions spéciales.', 'Chaque élément est accompagné d''instructions pour créer la ambiance parfaite.', 'Produits romantiques personnalisables. Qualité et élégance garanties.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', 'Nouveau', 'femme', 3),
  ('femme-4', 'Coffret Femme Soirée', 'Kit parfait pour vos événements élégants', 'Tout ce qu''il faut pour briller lors de vos soirées et événements formels.', 40000, 50000, array['/image/shop/catalogue-femme/IMG_2692.JPG'], array['Standard', 'VIP'], 'Le coffret soirée inclut des accessoires et articles de luxe pour vos événements. Promotion limitée.', 'Instructions d''utilisation incluses pour chaque article. Parfait pour les galas, mariages et événements corporatifs.', 'Accessoires de luxe personnalisables. Qualité premium garantie.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', 'Promo', 'femme', 4),
  ('homme-1', 'Box Homme Classique', 'Collection intemporelle pour hommes exigeants', 'Une box classique et élégante pour les hommes qui apprécient la qualité et le raffinement.', 30000, null::integer, array['/image/shop/catalogue-homme/IMG_2290.JPG'], array['Standard', 'Executive'], 'La box homme classique contient des articles sélectionnés pour répondre aux besoins des hommes modernes. Idéale pour les cadeaux et les occasions spéciales.', 'Chaque article est choisi pour sa qualité et son utilité. Parfait pour le quotidien ou les événements.', 'Produits de qualité premium sélectionnés pour hommes.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', '', 'homme', 5),
  ('homme-2', 'Coffret Homme Executive', 'Set premium pour le professionnel accompli', 'Notre collection executive pour les hommes d''affaires et les professionnels.', 45000, 55000, array['/image/shop/catalogue-homme/IMG_2684.JPG'], array['Standard', 'Premium'], 'Le coffret executive inclut des articles de luxe adaptés au monde professionnel. Promotion limitée.', 'Personnalisation disponible pour inclure votre logo ou vos couleurs d''entreprise.', 'Articles de luxe personnalisables. Qualité professionnelle garantie.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', 'Promo', 'homme', 6),
  ('homme-3', 'Box Homme Sportif', 'Collection dynamique pour hommes actifs', 'Une box pensée pour les hommes sportifs et actifs qui aiment le style et la performance.', 32000, null::integer, array['/image/shop/catalogue-homme/IMG_2685.JPG'], array['Standard', 'Pro'], 'La box sportif contient des articles adaptés au mode de vie actif. Parfaite pour les cadeaux et les occasions sportives.', 'Articles sélectionnés pour leur qualité et leur performance. Idéal pour les sportifs et les hommes actifs.', 'Produits sportifs de qualité premium. Performance et style garantis.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', 'Meilleure vente', 'homme', 7),
  ('homme-4', 'Coffret Homme Luxe', 'Création exclusive pour les moments précieux', 'Notre création la plus exclusive pour les moments vraiment spéciaux.', 55000, null::integer, array['/image/shop/catalogue-homme/IMG_2859.JPG'], array['Standard', 'Royal'], 'Le coffret luxe est notre création la plus exclusive. Parfait pour les grandes occasions et les cadeaux exceptionnels.', 'Personnalisation complète disponible. Chaque détail est pensé pour vous.', 'Articles de luxe ultra-personnalisables. Qualité exceptionnelle garantie.', 'Livraison gratuite partout en Côte d''Ivoire. Délai de livraison: 2-5 jours ouvrables.', '', 'homme', 8),
  ('bouquet-1', 'Bouquet Argent Classic', 'Arrangement floral élégant et raffiné', 'Un bouquet classique dans notre collection argent, élégant et raffiné pour toutes les occasions.', 20000, null::integer, array['/image/shop/catalogue-bouquet-argent/IMG_5296.jpg'], array['Petit', 'Moyen', 'Grand'], 'Le bouquet classic est notre proposition élégante pour les occasions standards. Composition florale soigneusement arrangée avec des fleurs de saison.', 'Livré avec instructions de soin pour maximiser la durée de vie des fleurs. Idéal pour les anniversaires et les remerciements.', 'Fleurs de saison fraîches, feuillage, emballage élégant.', 'Livraison gratuite à Abidjan et environs. Délai de livraison: 1-3 jours ouvrables.', 'Nouveau', 'bouquets', 9),
  ('bouquet-2', 'Bouquet Argent Premium', 'Composition florale luxueuse et exceptionnelle', 'Notre bouquet premium pour les occasions qui méritent l''exceptionnel.', 35000, null::integer, array['/image/shop/catalogue-bouquet-argent/IMG_5297.jpg'], array['Moyen', 'Grand', 'Royal'], 'Le bouquet premium utilise des fleurs rares et des arrangements sophistiqués. Pour les occasions vraiment spéciales.', 'Livré avec soins spécialisés pour les fleurs premium. Instructions détaillées incluses.', 'Fleurs premium rares, feuillage luxueux, emballage signature.', 'Livraison prioritaire à Abidjan et environs. Délai de livraison: 1-2 jours ouvrables.', '', 'bouquets', 10),
  ('bouquet-3', 'Bouquet Argent Royal', 'Création majestueuse pour les grandes occasions', 'Notre bouquet royal pour les événements d''exception qui demandent le meilleur.', 50000, null::integer, array['/image/shop/catalogue-bouquet-argent/IMG_5298.jpg'], array['Grand', 'Royal', 'Imperial'], 'Le bouquet royal est notre création la plus majestueuse. Arrangement floral grandiose pour les occasions exceptionnelles.', 'Installation de livraison disponible. Entretien inclus pour une semaine.', 'Fleurs exceptionnelles, arrangement royal, emballage impérial.', 'Livraison VIP avec installation disponible partout en Côte d''Ivoire. Délai de livraison: 1-2 jours ouvrables.', '', 'bouquets', 11),
  ('bouquet-4', 'Bouquet Argent Signature', 'Notre création signature, inoubliable et unique', 'Le bouquet signature est notre création la plus exclusive et personnalisable.', 65000, null::integer, array['/image/shop/catalogue-bouquet-argent/IMG_5299.jpg'], array['Signature', 'Custom'], 'Le bouquet signature est entièrement personnalisable selon vos envies. Notre création la plus exclusive.', 'Consultation personnalisée incluse. Design sur mesure garanti.', 'Fleurs sur mesure, arrangement signature, emballage personnalisé.', 'Livraison personnalisée avec service dédié. Délai selon la personnalisation.', 'Meilleure vente', 'bouquets', 12)
) as seed (id, name, tagline, description, price, original_price, images, sizes,
  details, how_to_use, ingredients, delivery, badge, category_id, position)
where not exists (select 1 from public.products);
