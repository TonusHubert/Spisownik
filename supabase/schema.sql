create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'worker');
create type public.membership_status as enum ('pending', 'approved', 'rejected');
create type public.inventory_status as enum ('active', 'archived');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  role public.app_role not null default 'worker',
  created_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 80),
  retention_days integer not null default 14 check (retention_days between 1 and 365),
  recidivism_default_interval_days integer not null default 1 check (recidivism_default_interval_days between 1 and 365 and recidivism_default_interval_days <= retention_days),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id)
);

create table public.store_memberships (
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.membership_status not null default 'pending',
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  primary key (store_id, user_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 80),
  is_fallback boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index one_fallback_category on public.categories (is_fallback) where is_fallback;

create table public.catalog_products (
  ean text primary key,
  name text not null,
  category_id uuid not null references public.categories(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table public.store_prices (
  store_id uuid not null references public.stores(id) on delete cascade,
  ean text not null references public.catalog_products(ean) on delete cascade,
  price numeric(12,2) not null check (price >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  primary key (store_id, ean)
);

create table public.inventories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  status public.inventory_status not null default 'active',
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  inventory_id uuid not null references public.inventories(id) on delete cascade,
  ean text not null,
  name text not null,
  category_id uuid not null references public.categories(id),
  quantity integer not null check (quantity > 0),
  price numeric(12,2) not null check (price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  flag_assigned boolean not null default false,
  verified boolean not null default false,
  verified_from text,
  verified_to text
);

create unique index inventory_items_active_ean on public.inventory_items (inventory_id, ean) where deleted_at is null;

create table public.reminder_views (
  user_id uuid not null references public.profiles(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  reminder_date date not null default current_date,
  primary key (user_id, store_id, reminder_date)
);

create table public.sensitive_products (
  id uuid primary key default gen_random_uuid(),
  ean text not null unique check (length(trim(ean)) between 1 and 32),
  name text not null check (length(trim(name)) between 1 and 120),
  image_path text,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id)
);

create table public.sensitive_product_checks (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid not null references public.sensitive_products(id) on delete cascade,
  check_date date not null,
  quantity integer not null check (quantity >= 0),
  checked_at timestamptz not null default now(),
  checked_by uuid not null references public.profiles(id),
  unique (store_id, product_id, check_date)
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create or replace function public.is_approved_member(target_store uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (
  select 1 from store_memberships
  where store_id = target_store and user_id = auth.uid() and status = 'approved'
) or is_admin() $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into profiles (id, email, display_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'display_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.approve_store_creator()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.created_by is not null then
    insert into store_memberships (store_id, user_id, status, reviewed_at, reviewed_by)
    values (new.id, new.created_by, 'approved', now(), new.created_by);
  end if;
  return new;
end;
$$;

create trigger on_store_created after insert on public.stores
for each row execute function public.approve_store_creator();

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  if new.updated_at = old.updated_at then new.updated_at = now(); end if;
  return new;
end;
$$;

create trigger inventories_updated before update on public.inventories
for each row execute function public.set_updated_at();
create trigger inventory_items_updated before update on public.inventory_items
for each row execute function public.set_updated_at();
create trigger catalog_products_updated before update on public.catalog_products
for each row execute function public.set_updated_at();

create or replace function public.protect_fallback_category()
returns trigger language plpgsql as $$
begin
  if old.is_fallback then
    raise exception 'Nie można zmienić ani usunąć kategorii Inne';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger categories_protect_fallback before update or delete on public.categories
for each row execute function public.protect_fallback_category();

create or replace function public.protect_inventory_status()
returns trigger language plpgsql as $$
begin
  if old.status = 'archived' and new is distinct from old then
    raise exception 'Archiwalny spis jest tylko do odczytu';
  end if;
  if new.status <> old.status and auth.uid() is not null
    and coalesce(current_setting('app.allow_inventory_status', true), '') <> 'true' then
    raise exception 'Status spisu może zmienić tylko automatyczne zadanie archiwizacji';
  end if;
  return new;
end;
$$;

create trigger inventories_protect_status before update on public.inventories
for each row execute function public.protect_inventory_status();

create or replace function public.protect_archived_inventory_item()
returns trigger language plpgsql as $$
declare target_inventory uuid;
begin
  target_inventory := case when tg_op = 'DELETE' then old.inventory_id else new.inventory_id end;
  if exists (select 1 from inventories where id = target_inventory and status = 'archived')
    and coalesce(current_setting('app.allow_inventory_flag', true), '') <> 'true' then
    raise exception 'Archiwalny spis jest tylko do odczytu';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger inventory_items_protect_archive before insert or update or delete on public.inventory_items
for each row execute function public.protect_archived_inventory_item();

create or replace function public.admin_delete_category(target_category uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare fallback_id uuid;
begin
  if not is_admin() then raise exception 'Brak uprawnień'; end if;
  select id into fallback_id from categories where is_fallback;
  if fallback_id is null then raise exception 'Nie znaleziono kategorii zastępczej Inne'; end if;
  if target_category = fallback_id then raise exception 'Nie można usunąć kategorii Inne'; end if;
  if not exists(select 1 from categories where id = target_category) then raise exception 'Nie znaleziono kategorii'; end if;
  update catalog_products set category_id = fallback_id where category_id = target_category;
  perform set_config('app.allow_inventory_flag', 'true', true);
  update inventory_items set category_id = fallback_id where category_id = target_category;
  delete from categories where id = target_category;
end;
$$;

create or replace function public.sync_inventory(payload jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid := (payload->>'store_id')::uuid;
begin
  if not is_approved_member(target_store) then raise exception 'Brak uprawnień'; end if;
  insert into inventories (id, store_id, name, status, created_at, created_by, updated_at)
  values (
    (payload->>'id')::uuid, target_store, trim(payload->>'name'), 'active',
    (payload->>'created_at')::timestamptz, auth.uid(), (payload->>'updated_at')::timestamptz
  )
  on conflict (id) do update set name = excluded.name, updated_at = excluded.updated_at
  where inventories.store_id = excluded.store_id and inventories.status = 'active' and excluded.updated_at >= inventories.updated_at;
end;
$$;

create or replace function public.sync_inventory_item(payload jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_inventory uuid := (payload->>'inventory_id')::uuid;
  target_store uuid;
  changed_at timestamptz := (payload->>'updated_at')::timestamptz;
begin
  select store_id into target_store from inventories where id = target_inventory and status = 'active';
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnień'; end if;

  if payload->>'deleted_at' is not null then
    update inventory_items set deleted_at = (payload->>'deleted_at')::timestamptz, updated_at = changed_at
    where id = (payload->>'id')::uuid and inventory_id = target_inventory and changed_at >= updated_at;
    return;
  end if;

  insert into catalog_products (ean, name, category_id, updated_at, updated_by)
  values (payload->>'ean', trim(payload->>'name'), (payload->>'category_id')::uuid, changed_at, auth.uid())
  on conflict (ean) do update set name = excluded.name, category_id = excluded.category_id, updated_at = excluded.updated_at, updated_by = auth.uid()
  where excluded.updated_at >= catalog_products.updated_at;

  insert into store_prices (store_id, ean, price, updated_at, updated_by)
  values (target_store, payload->>'ean', (payload->>'price')::numeric, changed_at, auth.uid())
  on conflict (store_id, ean) do update set price = excluded.price, updated_at = excluded.updated_at, updated_by = auth.uid()
  where excluded.updated_at >= store_prices.updated_at;

  insert into inventory_items (id, inventory_id, ean, name, category_id, quantity, price, created_at, updated_at, deleted_at)
  values (
    (payload->>'id')::uuid, target_inventory, payload->>'ean', trim(payload->>'name'),
    (payload->>'category_id')::uuid, (payload->>'quantity')::integer, (payload->>'price')::numeric,
    (payload->>'created_at')::timestamptz, changed_at, null
  )
  on conflict (id) do update set
    ean = excluded.ean, name = excluded.name, category_id = excluded.category_id, quantity = excluded.quantity,
    price = excluded.price, updated_at = excluded.updated_at, deleted_at = excluded.deleted_at
  where excluded.updated_at >= inventory_items.updated_at;
end;
$$;

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.store_memberships enable row level security;
alter table public.categories enable row level security;
alter table public.catalog_products enable row level security;
alter table public.store_prices enable row level security;
alter table public.inventories enable row level security;
alter table public.inventory_items enable row level security;
alter table public.reminder_views enable row level security;
alter table public.sensitive_products enable row level security;
alter table public.sensitive_product_checks enable row level security;

create policy profiles_self_read on profiles for select using (id = auth.uid() or is_admin());
create policy stores_authenticated_read on stores for select to authenticated using (true);
create policy stores_admin_write on stores for all to authenticated using (is_admin()) with check (is_admin());
create policy memberships_self_or_admin_read on store_memberships for select using (user_id = auth.uid() or is_admin());
create policy memberships_admin_write on store_memberships for all using (is_admin()) with check (is_admin());
create policy categories_authenticated_read on categories for select to authenticated using (true);
create policy categories_admin_write on categories for all to authenticated using (is_admin()) with check (is_admin());
create policy catalog_read on catalog_products for select to authenticated using (true);
create policy catalog_member_write on catalog_products for all to authenticated using (exists(select 1 from store_memberships where user_id = auth.uid() and status = 'approved')) with check (exists(select 1 from store_memberships where user_id = auth.uid() and status = 'approved'));
create policy prices_member_read on store_prices for select using (is_approved_member(store_id));
create policy prices_member_write on store_prices for all using (is_approved_member(store_id)) with check (is_approved_member(store_id));
create policy inventories_member_read on inventories for select using (is_approved_member(store_id));
create policy inventories_member_insert on inventories for insert with check (is_approved_member(store_id) and created_by = auth.uid());
create policy inventories_member_update on inventories for update using (is_approved_member(store_id)) with check (is_approved_member(store_id));
create policy items_member_read on inventory_items for select using (exists(select 1 from inventories i where i.id = inventory_id and is_approved_member(i.store_id)));
create policy items_member_write on inventory_items for all using (exists(select 1 from inventories i where i.id = inventory_id and is_approved_member(i.store_id))) with check (exists(select 1 from inventories i where i.id = inventory_id and is_approved_member(i.store_id)));
create policy reminders_self on reminder_views for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sensitive_products_authenticated_read on sensitive_products for select to authenticated using (true);
create policy sensitive_products_admin_write on sensitive_products for all to authenticated using (is_admin()) with check (is_admin());
create policy sensitive_checks_member_read on sensitive_product_checks for select to authenticated using (is_approved_member(store_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sensitive-product-images', 'sensitive-product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy sensitive_product_images_public_read on storage.objects
for select using (bucket_id = 'sensitive-product-images');
create policy sensitive_product_images_admin_insert on storage.objects
for insert to authenticated with check (bucket_id = 'sensitive-product-images' and public.is_admin());
create policy sensitive_product_images_admin_update on storage.objects
for update to authenticated using (bucket_id = 'sensitive-product-images' and public.is_admin())
with check (bucket_id = 'sensitive-product-images' and public.is_admin());
create policy sensitive_product_images_admin_delete on storage.objects
for delete to authenticated using (bucket_id = 'sensitive-product-images' and public.is_admin());

create or replace function public.archive_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid;
begin
  select store_id into target_store from inventories where id = target_inventory and status = 'active';
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien'; end if;
  perform set_config('app.allow_inventory_status', 'true', true);
  update inventories set status = 'archived', archived_at = now(), updated_at = now() where id = target_inventory;
end;
$$;

revoke all on function public.admin_delete_category(uuid) from public, anon;
grant execute on function public.admin_delete_category(uuid) to authenticated;

create or replace function public.set_inventory_item_flag(target_item uuid, assigned boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from inventory_items ii join inventories i on i.id = ii.inventory_id
    where ii.id = target_item and ii.deleted_at is null and i.status = 'archived' and is_approved_member(i.store_id)
  ) then raise exception 'Brak uprawnien lub spis nie jest w archiwum'; end if;
  perform set_config('app.allow_inventory_flag', 'true', true);
  update inventory_items set flag_assigned = assigned, updated_at = now() where id = target_item;
end;
$$;

create or replace function public.set_inventory_item_verified(target_item uuid, verified_value boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if verified_value is null then raise exception 'Brak wartości weryfikacji'; end if;
  if not exists (
    select 1 from inventory_items ii join inventories i on i.id = ii.inventory_id
    where ii.id = target_item and ii.deleted_at is null and i.status = 'archived' and is_approved_member(i.store_id)
  ) then raise exception 'Brak uprawnień lub spis nie jest w archiwum'; end if;
  perform set_config('app.allow_inventory_flag', 'true', true);
  update inventory_items set verified = verified_value, updated_at = now() where id = target_item;
end;
$$;

create or replace function public.set_inventory_item_verified_period(target_item uuid, from_value text, to_value text)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from inventory_items ii join inventories i on i.id = ii.inventory_id
    where ii.id = target_item and ii.deleted_at is null and i.status = 'archived' and is_approved_member(i.store_id)
  ) then raise exception 'Brak uprawnień lub spis nie jest w archiwum'; end if;
  perform set_config('app.allow_inventory_flag', 'true', true);
  update inventory_items set verified_from = nullif(from_value, ''), verified_to = nullif(to_value, ''), updated_at = now() where id = target_item;
end;
$$;

create or replace function public.submit_sensitive_product_check(target_store uuid, target_product uuid, shelf_quantity integer)
returns void language plpgsql security definer set search_path = public
as $$
declare today_warsaw date := timezone('Europe/Warsaw', now())::date;
begin
  if not is_approved_member(target_store) then raise exception 'Brak uprawnień do sklepu'; end if;
  if shelf_quantity is null or shelf_quantity < 0 then raise exception 'Nieprawidłowa liczba sztuk'; end if;
  if not exists (select 1 from sensitive_products where id = target_product) then raise exception 'Nie znaleziono produktu wrażliwego'; end if;
  insert into sensitive_product_checks (store_id, product_id, check_date, quantity, checked_at, checked_by)
  values (target_store, target_product, today_warsaw, shelf_quantity, now(), auth.uid())
  on conflict (store_id, product_id, check_date) do update
    set quantity = excluded.quantity, checked_at = excluded.checked_at, checked_by = excluded.checked_by;
end;
$$;

create or replace function public.delete_empty_active_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid;
begin
  if not is_admin() then raise exception 'Brak uprawnień'; end if;
  select store_id into target_store from inventories where id = target_inventory and status = 'active' for update;
  if target_store is null then raise exception 'Nie znaleziono aktywnego spisu'; end if;
  if exists (select 1 from inventory_items where inventory_id = target_inventory) then raise exception 'Spis nie jest pusty'; end if;
  delete from inventories where id = target_inventory and status = 'active';
end;
$$;

create or replace function public.delete_archived_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid; retention integer; archived timestamptz;
begin
  select i.store_id, s.retention_days, i.archived_at into target_store, retention, archived
  from inventories i join stores s on s.id = i.store_id
  where i.id = target_inventory and i.status = 'archived';
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien'; end if;
  if archived + make_interval(days => retention + 14) > now() then raise exception 'Okres archiwum jeszcze nie minal'; end if;
  perform set_config('app.allow_inventory_flag', 'true', true);
  delete from inventories where id = target_inventory;
end;
$$;

create or replace function public.sync_inventory(payload jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid := (payload->>'store_id')::uuid;
  target_inventory uuid := (payload->>'id')::uuid;
  existing_status public.inventory_status;
begin
  if not is_approved_member(target_store) then raise exception 'Brak uprawnien'; end if;
  select status into existing_status from inventories where id = target_inventory;
  if existing_status = 'archived' and not is_admin() then raise exception 'Archiwalny spis jest tylko do odczytu'; end if;
  if existing_status = 'archived' then perform set_config('app.allow_inventory_status', 'true', true); end if;

  insert into inventories (id, store_id, name, status, created_at, created_by, updated_at)
  values (
    target_inventory, target_store, trim(payload->>'name'), 'active',
    (payload->>'created_at')::timestamptz, auth.uid(), (payload->>'updated_at')::timestamptz
  )
  on conflict (id) do update set name = excluded.name, updated_at = excluded.updated_at
  where inventories.store_id = excluded.store_id
    and (inventories.status = 'active' or (inventories.status = 'archived' and is_admin()))
    and excluded.updated_at >= inventories.updated_at;
end;
$$;

create or replace function public.protect_inventory_status()
returns trigger language plpgsql as $$
begin
  if old.status = 'archived' and new is distinct from old
    and coalesce(current_setting('app.allow_inventory_status', true), '') <> 'true' then
    raise exception 'Archiwalny spis jest tylko do odczytu';
  end if;
  if new.status <> old.status and auth.uid() is not null
    and coalesce(current_setting('app.allow_inventory_status', true), '') <> 'true' then
    raise exception 'Status spisu moze zmienic tylko funkcja archiwizacji';
  end if;
  return new;
end;
$$;

create or replace function public.sync_inventory_item(payload jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_inventory uuid := (payload->>'inventory_id')::uuid;
  target_store uuid;
  target_status public.inventory_status;
  changed_at timestamptz := (payload->>'updated_at')::timestamptz;
begin
  select store_id, status into target_store, target_status from inventories where id = target_inventory;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien'; end if;
  if target_status = 'archived' and not is_admin() then raise exception 'Archiwalny spis jest tylko do odczytu'; end if;
  if target_status = 'archived' then perform set_config('app.allow_inventory_flag', 'true', true); end if;

  if payload->>'deleted_at' is not null then
    update inventory_items set deleted_at = (payload->>'deleted_at')::timestamptz, updated_at = changed_at
    where id = (payload->>'id')::uuid and inventory_id = target_inventory and changed_at >= updated_at;
    return;
  end if;

  insert into catalog_products (ean, name, category_id, updated_at, updated_by)
  values (payload->>'ean', trim(payload->>'name'), (payload->>'category_id')::uuid, changed_at, auth.uid())
  on conflict (ean) do update set name = excluded.name, category_id = excluded.category_id, updated_at = excluded.updated_at, updated_by = auth.uid()
  where excluded.updated_at >= catalog_products.updated_at;

  insert into store_prices (store_id, ean, price, updated_at, updated_by)
  values (target_store, payload->>'ean', (payload->>'price')::numeric, changed_at, auth.uid())
  on conflict (store_id, ean) do update set price = excluded.price, updated_at = excluded.updated_at, updated_by = auth.uid()
  where excluded.updated_at >= store_prices.updated_at;

  insert into inventory_items (id, inventory_id, ean, name, category_id, quantity, price, created_at, updated_at, deleted_at)
  values (
    (payload->>'id')::uuid, target_inventory, payload->>'ean', trim(payload->>'name'),
    (payload->>'category_id')::uuid, (payload->>'quantity')::integer, (payload->>'price')::numeric,
    (payload->>'created_at')::timestamptz, changed_at, null
  )
  on conflict (id) do update set
    ean = excluded.ean, name = excluded.name, category_id = excluded.category_id, quantity = excluded.quantity,
    price = excluded.price, updated_at = excluded.updated_at, deleted_at = excluded.deleted_at
  where excluded.updated_at >= inventory_items.updated_at;
end;
$$;

create or replace function public.restore_archived_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid;
begin
  select store_id into target_store from inventories where id = target_inventory and status = 'archived';
  if target_store is null or not is_admin() then raise exception 'Brak uprawnien'; end if;
  perform set_config('app.allow_inventory_status', 'true', true);
  update inventories set status = 'active', archived_at = null, updated_at = now() where id = target_inventory;
end;
$$;

create or replace function public.cancel_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid;
begin
  select store_id into target_store from inventories where id = target_inventory and status = 'active';
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien'; end if;
  delete from inventories where id = target_inventory;
end;
$$;

create or replace function public.delete_archived_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid; retention integer; archived timestamptz;
begin
  select i.store_id, s.retention_days, i.archived_at into target_store, retention, archived
  from inventories i join stores s on s.id = i.store_id
  where i.id = target_inventory and i.status = 'archived';
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien'; end if;
  if not is_admin() and archived + make_interval(days => retention + 14) > now() then raise exception 'Okres archiwum jeszcze nie minal'; end if;
  perform set_config('app.allow_inventory_flag', 'true', true);
  delete from inventories where id = target_inventory;
end;
$$;

-- Automatyczne porzadkowanie: usuwa wszystkie archiwalne spisy po okresie archiwum sklepu + 14 dni zapasu,
-- niezaleznie od tego, czy wszedzie nadano flagi lub zaznaczono weryfikacje.
create or replace function public.purge_expired_inventories()
returns integer language plpgsql security definer set search_path = public
as $$
declare removed integer;
begin
  perform set_config('app.allow_inventory_flag', 'true', true);
  with expired as (
    delete from inventories i
    using stores s
    where s.id = i.store_id and i.status = 'archived'
      and i.archived_at + make_interval(days => s.retention_days + 14) <= now()
    returning i.id
  )
  select count(*) into removed from expired;
  return removed;
end;
$$;

grant execute on function public.admin_delete_category(uuid) to authenticated;
grant execute on function public.archive_inventory(uuid) to authenticated;
grant execute on function public.restore_archived_inventory(uuid) to authenticated;
revoke all on function public.cancel_inventory(uuid) from public, anon;
grant execute on function public.cancel_inventory(uuid) to authenticated;
grant execute on function public.set_inventory_item_flag(uuid, boolean) to authenticated;
revoke all on function public.set_inventory_item_verified(uuid, boolean) from public, anon;
revoke all on function public.submit_sensitive_product_check(uuid, uuid, integer) from public, anon;
revoke all on function public.delete_empty_active_inventory(uuid) from public, anon;
grant execute on function public.set_inventory_item_verified(uuid, boolean) to authenticated;
revoke all on function public.set_inventory_item_verified_period(uuid, text, text) from public, anon;
grant execute on function public.set_inventory_item_verified_period(uuid, text, text) to authenticated;
revoke all on function public.purge_expired_inventories() from public, anon;
grant execute on function public.purge_expired_inventories() to authenticated;
grant execute on function public.submit_sensitive_product_check(uuid, uuid, integer) to authenticated;
grant execute on function public.delete_empty_active_inventory(uuid) to authenticated;
revoke all on function public.delete_archived_inventory(uuid) from public, anon;
grant execute on function public.delete_archived_inventory(uuid) to authenticated;
grant execute on function public.sync_inventory(jsonb) to authenticated;
grant execute on function public.sync_inventory_item(jsonb) to authenticated;

create type public.suspicious_transaction_type as enum ('receipt', 'application');

create table public.suspicious_transactions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  entry_type public.suspicious_transaction_type not null,
  reference_number text not null check (length(trim(reference_number)) between 1 and 80),
  receipt_date date,
  note text check (note is null or length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id),
  created_by_name text not null,
  checked_at timestamptz,
  checked_by uuid references public.profiles(id),
  checked_by_name text,
  check (
    (entry_type = 'receipt' and receipt_date is not null)
    or (entry_type = 'application' and receipt_date is null)
  ),
  check (
    (checked_at is null and checked_by is null and checked_by_name is null)
    or (checked_at is not null and checked_by is not null and checked_by_name is not null)
  )
);

create unique index suspicious_transactions_pending_number
on public.suspicious_transactions (store_id, entry_type, lower(trim(reference_number)))
where checked_at is null;

create index suspicious_transactions_store_created
on public.suspicious_transactions (store_id, created_at desc);

create table public.transaction_reminder_views (
  user_id uuid not null references public.profiles(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  reminder_date date not null,
  primary key (user_id, store_id, reminder_date)
);

alter table public.suspicious_transactions enable row level security;
alter table public.transaction_reminder_views enable row level security;

create policy suspicious_transactions_member_read on public.suspicious_transactions
for select to authenticated using (is_approved_member(store_id));
create policy transaction_reminders_self on public.transaction_reminder_views
for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and is_approved_member(store_id));

create or replace function public.add_suspicious_transaction(
  target_store uuid,
  target_type public.suspicious_transaction_type,
  target_number text,
  target_receipt_date date,
  target_note text
)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  new_id uuid;
  author_name text;
  today_warsaw date := timezone('Europe/Warsaw', now())::date;
begin
  if not is_approved_member(target_store) then raise exception 'Brak uprawnien do sklepu'; end if;
  if target_type is null or length(trim(coalesce(target_number, ''))) not between 1 and 80 then raise exception 'Podaj prawidlowy numer'; end if;
  if target_note is not null and length(target_note) > 500 then raise exception 'Notatka jest za dluga'; end if;
  if target_type = 'receipt' and (target_receipt_date is null or target_receipt_date > today_warsaw) then raise exception 'Data paragonu nie moze byc przyszla'; end if;
  if target_type = 'application' then target_receipt_date := null; end if;
  if exists (
    select 1 from suspicious_transactions
    where store_id = target_store and entry_type = target_type
      and lower(trim(reference_number)) = lower(trim(target_number)) and checked_at is null
  ) then raise exception 'Taki oczekujacy numer juz istnieje'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into author_name from profiles where id = auth.uid();
  insert into suspicious_transactions (store_id, entry_type, reference_number, receipt_date, note, created_by, created_by_name)
  values (target_store, target_type, trim(target_number), target_receipt_date, nullif(trim(coalesce(target_note, '')), ''), auth.uid(), author_name)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.update_suspicious_transaction(
  target_id uuid,
  target_type public.suspicious_transaction_type,
  target_number text,
  target_receipt_date date,
  target_note text
)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  today_warsaw date := timezone('Europe/Warsaw', now())::date;
begin
  select store_id into target_store from suspicious_transactions where id = target_id and checked_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub wpis zostal juz sprawdzony'; end if;
  if target_type is null or length(trim(coalesce(target_number, ''))) not between 1 and 80 then raise exception 'Podaj prawidlowy numer'; end if;
  if target_note is not null and length(target_note) > 500 then raise exception 'Notatka jest za dluga'; end if;
  if target_type = 'receipt' and (target_receipt_date is null or target_receipt_date > today_warsaw) then raise exception 'Data paragonu nie moze byc przyszla'; end if;
  if target_type = 'application' then target_receipt_date := null; end if;
  if exists (
    select 1 from suspicious_transactions
    where id <> target_id and store_id = target_store and entry_type = target_type
      and lower(trim(reference_number)) = lower(trim(target_number)) and checked_at is null
  ) then raise exception 'Taki oczekujacy numer juz istnieje'; end if;
  update suspicious_transactions
  set entry_type = target_type, reference_number = trim(target_number), receipt_date = target_receipt_date,
      note = nullif(trim(coalesce(target_note, '')), '')
  where id = target_id;
end;
$$;

create or replace function public.delete_suspicious_transaction(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid;
begin
  select store_id into target_store from suspicious_transactions where id = target_id and checked_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub wpis zostal juz sprawdzony'; end if;
  delete from suspicious_transactions where id = target_id;
end;
$$;

create or replace function public.check_suspicious_transaction(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  checker_name text;
begin
  select store_id into target_store from suspicious_transactions where id = target_id and checked_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub wpis zostal juz sprawdzony'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into checker_name from profiles where id = auth.uid();
  update suspicious_transactions
  set checked_at = now(), checked_by = auth.uid(), checked_by_name = checker_name
  where id = target_id;
end;
$$;

revoke all on function public.add_suspicious_transaction(uuid, public.suspicious_transaction_type, text, date, text) from public, anon;
revoke all on function public.update_suspicious_transaction(uuid, public.suspicious_transaction_type, text, date, text) from public, anon;
revoke all on function public.delete_suspicious_transaction(uuid) from public, anon;
revoke all on function public.check_suspicious_transaction(uuid) from public, anon;
grant execute on function public.add_suspicious_transaction(uuid, public.suspicious_transaction_type, text, date, text) to authenticated;
grant execute on function public.update_suspicious_transaction(uuid, public.suspicious_transaction_type, text, date, text) to authenticated;
grant execute on function public.delete_suspicious_transaction(uuid) to authenticated;
grant execute on function public.check_suspicious_transaction(uuid) to authenticated;

insert into public.categories (name, is_fallback) values
('Perfumy', false), ('Makijaż', false), ('Pielęgnacja twarzy', false),
('Pielęgnacja ciała', false), ('Włosy', false), ('Higiena', false),
('Golenie', false), ('Zdrowie', false), ('Chemia domowa', false),
('Artykuły dziecięce', false), ('Inne', true);

-- Po utworzeniu pierwszego konta nadaj administratora:
-- update public.profiles set role = 'admin' where email = 'admin@example.com';

-- Recydywa: cykliczny monitoring numerow aplikacji i paragonow.
create type public.recidivism_entry_type as enum ('receipt', 'application');

create table public.recidivism_entries (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  entry_type public.recidivism_entry_type not null,
  reference_number text not null check (length(trim(reference_number)) between 1 and 80),
  receipt_date date,
  note text check (note is null or length(note) <= 500),
  interval_override_days integer check (interval_override_days is null or interval_override_days between 1 and 365),
  next_check_date date,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id),
  created_by_name text not null,
  last_checked_at timestamptz,
  closed_at timestamptz,
  closed_by uuid references public.profiles(id),
  closed_by_name text,
  check ((entry_type = 'receipt' and receipt_date is not null) or (entry_type = 'application' and receipt_date is null)),
  check (
    (closed_at is null and closed_by is null and closed_by_name is null and next_check_date is not null)
    or (closed_at is not null and closed_by is not null and closed_by_name is not null and next_check_date is null)
  )
);

create unique index recidivism_entries_active_number
on public.recidivism_entries (store_id, entry_type, lower(trim(reference_number)))
where closed_at is null;
create index recidivism_entries_store_due on public.recidivism_entries (store_id, next_check_date) where closed_at is null;

create table public.recidivism_checks (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.recidivism_entries(id) on delete cascade,
  checked_at timestamptz not null default now(),
  checked_by uuid not null references public.profiles(id),
  checked_by_name text not null,
  period_from date not null,
  period_to date not null,
  interval_days integer not null check (interval_days between 1 and 365),
  gap_days integer not null default 0 check (gap_days >= 0),
  check (period_from <= period_to)
);
create index recidivism_checks_entry_checked on public.recidivism_checks (entry_id, checked_at desc);

create table public.recidivism_reminder_views (
  user_id uuid not null references public.profiles(id) on delete cascade,
  reminder_date date not null,
  primary key (user_id, reminder_date)
);

alter table public.recidivism_entries enable row level security;
alter table public.recidivism_checks enable row level security;
alter table public.recidivism_reminder_views enable row level security;
create policy recidivism_entries_member_read on public.recidivism_entries
for select to authenticated using (is_approved_member(store_id));
create policy recidivism_checks_member_read on public.recidivism_checks
for select to authenticated using (
  exists (select 1 from public.recidivism_entries entry where entry.id = entry_id and is_approved_member(entry.store_id))
);
create policy recidivism_reminders_self on public.recidivism_reminder_views
for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.validate_store_recidivism_settings()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.recidivism_default_interval_days is null
     or new.recidivism_default_interval_days not between 1 and 365
     or new.recidivism_default_interval_days > new.retention_days then
    raise exception 'Domyslny okres Recydywy musi miescic sie w retencji sklepu';
  end if;
  if tg_op = 'UPDATE' and new.retention_days < old.retention_days and exists (
    select 1 from recidivism_entries
    where store_id = new.id and closed_at is null and interval_override_days is not null
      and interval_override_days > new.retention_days
  ) then raise exception 'Najpierw skroc okres przypomnien w aktywnych wpisach Recydywy'; end if;
  return new;
end;
$$;
create trigger stores_validate_recidivism_settings
before insert or update of retention_days, recidivism_default_interval_days on public.stores
for each row execute function public.validate_store_recidivism_settings();

create or replace function public.recalculate_store_recidivism_schedule()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.recidivism_default_interval_days is distinct from old.recidivism_default_interval_days then
    update recidivism_entries
    set next_check_date = coalesce(
      timezone('Europe/Warsaw', last_checked_at)::date,
      timezone('Europe/Warsaw', created_at)::date
    ) + new.recidivism_default_interval_days
    where store_id = new.id and closed_at is null and interval_override_days is null;
  end if;
  return new;
end;
$$;
create trigger stores_recalculate_recidivism_schedule
after update of recidivism_default_interval_days on public.stores
for each row execute function public.recalculate_store_recidivism_schedule();

create or replace function public.add_suspicious_transactions(target_entries jsonb)
returns uuid[] language plpgsql security definer set search_path = public
as $$
declare item jsonb; inserted_ids uuid[] := '{}'; inserted_id uuid;
begin
  if jsonb_typeof(target_entries) <> 'array' or jsonb_array_length(target_entries) not between 1 and 100 then
    raise exception 'Podaj od 1 do 100 transakcji';
  end if;
  for item in select value from jsonb_array_elements(target_entries) loop
    inserted_id := add_suspicious_transaction(
      (item->>'store_id')::uuid,
      (item->>'entry_type')::public.suspicious_transaction_type,
      item->>'reference_number', nullif(item->>'receipt_date', '')::date, item->>'note'
    );
    inserted_ids := array_append(inserted_ids, inserted_id);
  end loop;
  return inserted_ids;
end;
$$;

create or replace function public.add_recidivism_entries(target_entries jsonb)
returns uuid[] language plpgsql security definer set search_path = public
as $$
declare
  item jsonb; target_store uuid; target_type public.recidivism_entry_type; target_number text;
  target_receipt_date date; target_note text; target_override integer; retention integer;
  default_interval integer; effective_interval integer; author_name text;
  today_warsaw date := timezone('Europe/Warsaw', now())::date;
  inserted_ids uuid[] := '{}'; inserted_id uuid;
begin
  if jsonb_typeof(target_entries) <> 'array' or jsonb_array_length(target_entries) not between 1 and 100 then
    raise exception 'Podaj od 1 do 100 wpisow Recydywy';
  end if;
  select coalesce(nullif(trim(display_name), ''), email) into author_name from profiles where id = auth.uid();
  if author_name is null then raise exception 'Nie znaleziono profilu'; end if;
  for item in select value from jsonb_array_elements(target_entries) loop
    target_store := (item->>'store_id')::uuid;
    target_type := (item->>'entry_type')::public.recidivism_entry_type;
    target_number := trim(coalesce(item->>'reference_number', ''));
    target_receipt_date := nullif(item->>'receipt_date', '')::date;
    target_note := nullif(trim(coalesce(item->>'note', '')), '');
    target_override := nullif(item->>'interval_override_days', '')::integer;
    if not is_approved_member(target_store) then raise exception 'Brak uprawnien do sklepu'; end if;
    select retention_days, recidivism_default_interval_days into retention, default_interval from stores where id = target_store;
    if retention is null then raise exception 'Nie znaleziono sklepu'; end if;
    effective_interval := coalesce(target_override, default_interval);
    if length(target_number) not between 1 and 80 then raise exception 'Podaj prawidlowy numer'; end if;
    if target_note is not null and length(target_note) > 500 then raise exception 'Notatka jest za dluga'; end if;
    if effective_interval not between 1 and retention then raise exception 'Okres przypomnien przekracza retencje sklepu'; end if;
    if target_type = 'receipt' and (target_receipt_date is null or target_receipt_date > today_warsaw) then raise exception 'Data paragonu nie moze byc przyszla'; end if;
    if target_type = 'application' then target_receipt_date := null; end if;
    if exists (
      select 1 from recidivism_entries where store_id = target_store and entry_type = target_type and closed_at is null
        and lower(trim(reference_number)) = lower(target_number)
    ) then raise exception 'Taki aktywny numer juz istnieje'; end if;
    insert into recidivism_entries (
      store_id, entry_type, reference_number, receipt_date, note, interval_override_days,
      next_check_date, created_by, created_by_name
    ) values (
      target_store, target_type, target_number, target_receipt_date, target_note, target_override,
      today_warsaw + effective_interval, auth.uid(), author_name
    ) returning id into inserted_id;
    inserted_ids := array_append(inserted_ids, inserted_id);
  end loop;
  return inserted_ids;
end;
$$;

create or replace function public.update_recidivism_entry(
  target_id uuid, target_type public.recidivism_entry_type, target_number text,
  target_receipt_date date, target_note text, target_interval_override_days integer
)
returns void language plpgsql security definer set search_path = public
as $$
declare
  entry_row recidivism_entries%rowtype; retention integer; default_interval integer;
  effective_interval integer; baseline_date date; today_warsaw date := timezone('Europe/Warsaw', now())::date;
begin
  select * into entry_row from recidivism_entries where id = target_id and closed_at is null for update;
  if entry_row.id is null or not is_approved_member(entry_row.store_id) then raise exception 'Brak uprawnien lub monitoring zostal zakonczony'; end if;
  select retention_days, recidivism_default_interval_days into retention, default_interval from stores where id = entry_row.store_id;
  effective_interval := coalesce(target_interval_override_days, default_interval);
  if length(trim(coalesce(target_number, ''))) not between 1 and 80 then raise exception 'Podaj prawidlowy numer'; end if;
  if target_note is not null and length(target_note) > 500 then raise exception 'Notatka jest za dluga'; end if;
  if effective_interval not between 1 and retention then raise exception 'Okres przypomnien przekracza retencje sklepu'; end if;
  if target_type = 'receipt' and (target_receipt_date is null or target_receipt_date > today_warsaw) then raise exception 'Data paragonu nie moze byc przyszla'; end if;
  if target_type = 'application' then target_receipt_date := null; end if;
  if exists (
    select 1 from recidivism_entries where id <> target_id and store_id = entry_row.store_id
      and entry_type = target_type and closed_at is null and lower(trim(reference_number)) = lower(trim(target_number))
  ) then raise exception 'Taki aktywny numer juz istnieje'; end if;
  baseline_date := coalesce(timezone('Europe/Warsaw', entry_row.last_checked_at)::date, timezone('Europe/Warsaw', entry_row.created_at)::date);
  update recidivism_entries set
    entry_type = target_type, reference_number = trim(target_number), receipt_date = target_receipt_date,
    note = nullif(trim(coalesce(target_note, '')), ''), interval_override_days = target_interval_override_days,
    next_check_date = baseline_date + effective_interval
  where id = target_id;
end;
$$;

create or replace function public.check_recidivism_entry(target_id uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  entry_row recidivism_entries%rowtype; retention integer; default_interval integer; effective_interval integer;
  checker_name text; today_warsaw date := timezone('Europe/Warsaw', now())::date;
  intended_from date; available_from date; verified_from date; missed integer; next_due date;
begin
  select * into entry_row from recidivism_entries where id = target_id and closed_at is null for update;
  if entry_row.id is null or not is_approved_member(entry_row.store_id) then raise exception 'Brak uprawnien lub monitoring zostal zakonczony'; end if;
  if entry_row.next_check_date > today_warsaw then raise exception 'Termin kontroli jeszcze nie nadszedl'; end if;
  select retention_days, recidivism_default_interval_days into retention, default_interval from stores where id = entry_row.store_id;
  effective_interval := coalesce(entry_row.interval_override_days, default_interval);
  intended_from := coalesce(timezone('Europe/Warsaw', entry_row.last_checked_at)::date, timezone('Europe/Warsaw', entry_row.created_at)::date) + 1;
  available_from := today_warsaw - retention + 1; verified_from := greatest(intended_from, available_from);
  missed := greatest(0, available_from - intended_from); next_due := today_warsaw + effective_interval;
  select coalesce(nullif(trim(display_name), ''), email) into checker_name from profiles where id = auth.uid();
  insert into recidivism_checks (entry_id, checked_by, checked_by_name, period_from, period_to, interval_days, gap_days)
  values (target_id, auth.uid(), checker_name, verified_from, today_warsaw, effective_interval, missed);
  update recidivism_entries set last_checked_at = now(), next_check_date = next_due where id = target_id;
  return jsonb_build_object('period_from', verified_from, 'period_to', today_warsaw, 'gap_days', missed, 'next_check_date', next_due);
end;
$$;

create or replace function public.close_recidivism_entry(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid; closer_name text;
begin
  select store_id into target_store from recidivism_entries where id = target_id and closed_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub monitoring zostal zakonczony'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into closer_name from profiles where id = auth.uid();
  update recidivism_entries set closed_at = now(), closed_by = auth.uid(), closed_by_name = closer_name, next_check_date = null where id = target_id;
end;
$$;

create or replace function public.delete_recidivism_entry(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not is_admin() then raise exception 'Tylko administrator moze trwale usuwac wpisy Recydywy'; end if;
  if not exists (select 1 from recidivism_entries where id = target_id) then raise exception 'Nie znaleziono wpisu'; end if;
  delete from recidivism_entries where id = target_id;
end;
$$;

create or replace function public.update_store_settings(
  target_store uuid, target_name text, target_retention_days integer,
  target_recidivism_default_interval_days integer
)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not is_admin() then raise exception 'Brak uprawnien'; end if;
  if length(trim(coalesce(target_name, ''))) not between 1 and 80 then raise exception 'Podaj prawidlowa nazwe sklepu'; end if;
  if target_retention_days not between 1 and 365 then raise exception 'Retencja musi wynosic od 1 do 365 dni'; end if;
  if target_recidivism_default_interval_days not between 1 and target_retention_days then raise exception 'Domyslny okres Recydywy musi miescic sie w retencji sklepu'; end if;
  update stores set name = trim(target_name), retention_days = target_retention_days,
    recidivism_default_interval_days = target_recidivism_default_interval_days where id = target_store;
  if not found then raise exception 'Nie znaleziono sklepu'; end if;
end;
$$;

revoke all on function public.add_suspicious_transactions(jsonb) from public, anon;
revoke all on function public.add_recidivism_entries(jsonb) from public, anon;
revoke all on function public.update_recidivism_entry(uuid, public.recidivism_entry_type, text, date, text, integer) from public, anon;
revoke all on function public.check_recidivism_entry(uuid) from public, anon;
revoke all on function public.close_recidivism_entry(uuid) from public, anon;
revoke all on function public.delete_recidivism_entry(uuid) from public, anon;
revoke all on function public.update_store_settings(uuid, text, integer, integer) from public, anon;
grant execute on function public.add_suspicious_transactions(jsonb) to authenticated;
grant execute on function public.add_recidivism_entries(jsonb) to authenticated;
grant execute on function public.update_recidivism_entry(uuid, public.recidivism_entry_type, text, date, text, integer) to authenticated;
grant execute on function public.check_recidivism_entry(uuid) to authenticated;
grant execute on function public.close_recidivism_entry(uuid) to authenticated;
grant execute on function public.delete_recidivism_entry(uuid) to authenticated;
grant execute on function public.update_store_settings(uuid, text, integer, integer) to authenticated;

-- R3: logiczne usuwanie, audyt operacji i odzyskiwanie.
-- Uruchom po schema.sql oraz dotychczasowych migracjach.

alter table public.stores add column if not exists deleted_at timestamptz;
alter table public.stores add column if not exists deleted_by uuid references public.profiles(id) on delete set null;
alter table public.stores add column if not exists deletion_reason text;

alter table public.inventories add column if not exists deleted_at timestamptz;
alter table public.inventories add column if not exists deleted_by uuid references public.profiles(id) on delete set null;
alter table public.inventories add column if not exists deletion_reason text;

alter table public.inventory_items add column if not exists deleted_by uuid references public.profiles(id) on delete set null;
alter table public.inventory_items add column if not exists deletion_reason text;

create index if not exists stores_deleted_at_idx on public.stores (deleted_at);
create index if not exists inventories_deleted_at_idx on public.inventories (deleted_at);
create index if not exists inventory_items_deleted_at_idx on public.inventory_items (deleted_at);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  action text not null check (length(trim(action)) between 1 and 80),
  entity_type text not null check (entity_type in ('store', 'inventory', 'item')),
  entity_id uuid not null,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  occurred_at timestamptz not null default now(),
  reason text not null check (length(trim(reason)) between 1 and 500),
  metadata jsonb not null default '{}'::jsonb,
  recovery_until timestamptz,
  dedupe_key text unique
);

-- Historia audytu jest append-only. Nie wiążemy operatora kluczem FK,
-- aby usunięcie profilu nie mogło zmienić historycznego wpisu.
alter table public.audit_log drop constraint if exists audit_log_actor_id_fkey;
create or replace function public.protect_audit_log_immutable()
returns trigger language plpgsql
as $$
begin
  raise exception 'audit_log jest niezmienny';
end;
$$;
drop trigger if exists audit_log_immutable on public.audit_log;
create trigger audit_log_immutable
before update or delete on public.audit_log
for each row execute function public.protect_audit_log_immutable();

create index if not exists audit_log_occurred_at_idx on public.audit_log (occurred_at desc);
create index if not exists audit_log_entity_idx on public.audit_log (entity_type, entity_id, occurred_at desc);

alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
drop policy if exists audit_log_admin_read on public.audit_log;
create policy audit_log_admin_read on public.audit_log
for select to authenticated using (public.is_admin());

create or replace function public.is_approved_member(target_store uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from store_memberships m
    join stores s on s.id = m.store_id
    where m.store_id = target_store
      and m.user_id = auth.uid()
      and m.status = 'approved'
      and s.deleted_at is null
  ) or public.is_admin()
$$;

create or replace function public.record_audit_event(
  target_action text,
  target_entity_type text,
  target_entity_id uuid,
  target_reason text,
  target_metadata jsonb default '{}'::jsonb,
  target_recovery_until timestamptz default null,
  target_dedupe_key text default null
)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  event_id uuid;
  author_name text;
begin
  if target_action is null or length(trim(target_action)) not between 1 and 80 then
    raise exception 'Nieprawidlowa operacja audytu';
  end if;
  if target_entity_type not in ('store', 'inventory', 'item') then
    raise exception 'Nieprawidlowy typ rekordu audytu';
  end if;
  if length(trim(coalesce(target_reason, ''))) not between 1 and 500 then
    raise exception 'Powod operacji jest wymagany';
  end if;

  select coalesce(nullif(trim(display_name), ''), email, 'Automat')
    into author_name
  from profiles
  where id = auth.uid();
  author_name := coalesce(author_name, 'Automat systemowy');

  insert into audit_log (
    action, entity_type, entity_id, actor_id, actor_name, reason,
    metadata, recovery_until, dedupe_key
  )
  values (
    trim(target_action), target_entity_type, target_entity_id, auth.uid(),
    author_name, trim(target_reason), coalesce(target_metadata, '{}'::jsonb),
    target_recovery_until, target_dedupe_key
  )
  on conflict (dedupe_key) do nothing
  returning id into event_id;

  return event_id;
end;
$$;

create or replace function public.preview_store_deletion(target_store uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  store_row public.stores%rowtype;
  inventory_count bigint;
  active_inventory_count bigint;
  archived_inventory_count bigint;
  item_count bigint;
  active_item_count bigint;
  quantity_total bigint;
  value_total numeric;
  membership_count bigint;
  price_count bigint;
  sensitive_check_count bigint;
  transaction_count bigint;
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  select * into store_row from stores where id = target_store and deleted_at is null;
  if not found then raise exception 'Nie znaleziono aktywnego sklepu'; end if;

  select count(*), count(*) filter (where status = 'active'), count(*) filter (where status = 'archived')
    into inventory_count, active_inventory_count, archived_inventory_count
  from inventories where store_id = target_store and deleted_at is null;

  select count(*), count(*) filter (where ii.deleted_at is null),
         coalesce(sum(ii.quantity) filter (where ii.deleted_at is null), 0),
         coalesce(sum(ii.quantity * ii.price) filter (where ii.deleted_at is null), 0)
    into item_count, active_item_count, quantity_total, value_total
  from inventory_items ii
  join inventories i on i.id = ii.inventory_id
  where i.store_id = target_store and i.deleted_at is null;

  select count(*) into membership_count from store_memberships where store_id = target_store;
  select count(*) into price_count from store_prices where store_id = target_store;
  select count(*) into sensitive_check_count from sensitive_product_checks where store_id = target_store;
  select count(*) into transaction_count from suspicious_transactions where store_id = target_store;

  return jsonb_build_object(
    'store_id', store_row.id,
    'store_name', store_row.name,
    'inventory_count', inventory_count,
    'active_inventory_count', active_inventory_count,
    'archived_inventory_count', archived_inventory_count,
    'item_count', item_count,
    'active_item_count', active_item_count,
    'quantity_total', quantity_total,
    'value_total', value_total,
    'membership_count', membership_count,
    'price_count', price_count,
    'sensitive_check_count', sensitive_check_count,
    'transaction_count', transaction_count,
    'recovery_days', 14
  );
end;
$$;

create or replace function public.preview_inventory_deletion(target_inventory uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  inventory_row public.inventories%rowtype;
  store_row public.stores%rowtype;
  item_count bigint;
  active_item_count bigint;
  quantity_total bigint;
  value_total numeric;
begin
  select i.* into inventory_row
  from inventories i
  join stores s on s.id = i.store_id
  where i.id = target_inventory and i.deleted_at is null and s.deleted_at is null;
  if not found then
    raise exception 'Nie znaleziono spisu lub brak uprawnien';
  end if;
  select * into store_row from stores where id = inventory_row.store_id and deleted_at is null;
  if not public.is_admin() and not public.is_approved_member(store_row.id) then
    raise exception 'Nie znaleziono spisu lub brak uprawnien';
  end if;

  select count(*), count(*) filter (where deleted_at is null),
         coalesce(sum(quantity) filter (where deleted_at is null), 0),
         coalesce(sum(quantity * price) filter (where deleted_at is null), 0)
    into item_count, active_item_count, quantity_total, value_total
  from inventory_items where inventory_id = target_inventory;

  return jsonb_build_object(
    'inventory_id', inventory_row.id,
    'inventory_name', inventory_row.name,
    'store_id', store_row.id,
    'store_name', store_row.name,
    'status', inventory_row.status,
    'item_count', item_count,
    'active_item_count', active_item_count,
    'quantity_total', quantity_total,
    'value_total', value_total,
    'recovery_days', 14
  );
end;
$$;

create or replace function public.archive_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid;
begin
  select i.store_id into target_store
  from inventories i
  join stores s on s.id = i.store_id
  where i.id = target_inventory and i.status = 'active' and i.deleted_at is null and s.deleted_at is null;
  if target_store is null or not public.is_approved_member(target_store) then raise exception 'Brak uprawnien'; end if;
  perform set_config('app.allow_inventory_status', 'true', true);
  update inventories set status = 'archived', archived_at = now(), updated_at = now()
  where id = target_inventory and deleted_at is null;
end;
$$;

create or replace function public.restore_archived_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare inventory_row public.inventories%rowtype;
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  select * into inventory_row
  from inventories
  where id = target_inventory and status = 'archived' and deleted_at is null
  for update;
  if not found then raise exception 'Nie znaleziono aktywnego archiwalnego spisu'; end if;
  perform set_config('app.allow_inventory_status', 'true', true);
  update inventories set status = 'active', archived_at = null, updated_at = now()
  where id = target_inventory;
  perform public.record_audit_event(
    'archive_restore', 'inventory', target_inventory, 'Przywrocenie archiwalnego spisu',
    jsonb_build_object('inventory_name', inventory_row.name, 'store_id', inventory_row.store_id)
  );
end;
$$;

create or replace function public.soft_delete_store(
  target_store uuid,
  expected_name text,
  target_reason text
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  store_row public.stores%rowtype;
  summary jsonb;
  deleted_at_value timestamptz := now();
  recovery_until_value timestamptz := now() + interval '14 days';
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  if length(trim(coalesce(target_reason, ''))) not between 1 and 500 then
    raise exception 'Powod usuniecia jest wymagany';
  end if;

  select * into store_row from stores where id = target_store and deleted_at is null for update;
  if not found then raise exception 'Sklep nie istnieje albo jest juz usuniety'; end if;
  if trim(coalesce(expected_name, '')) <> store_row.name then
    raise exception 'Nazwa sklepu nie pasuje. Odswiez dane i sprobuj ponownie';
  end if;

  summary := public.preview_store_deletion(target_store);
  perform set_config('app.allow_destructive_operation', 'true', true);
  update stores
  set deleted_at = deleted_at_value, deleted_by = auth.uid(), deletion_reason = trim(target_reason)
  where id = target_store;

  perform public.record_audit_event(
    'soft_delete', 'store', target_store, target_reason,
    summary || jsonb_build_object('deleted_at', deleted_at_value),
    recovery_until_value
  );
  return summary || jsonb_build_object('deleted_at', deleted_at_value, 'recovery_until', recovery_until_value);
end;
$$;

create or replace function public.soft_delete_inventory(
  target_inventory uuid,
  target_reason text
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  inventory_row public.inventories%rowtype;
  store_id_value uuid;
  summary jsonb;
  deleted_at_value timestamptz := now();
  recovery_until_value timestamptz := now() + interval '14 days';
begin
  if length(trim(coalesce(target_reason, ''))) not between 1 and 500 then
    raise exception 'Powod usuniecia jest wymagany';
  end if;

  select i.* into inventory_row
  from inventories i
  join stores s on s.id = i.store_id
  where i.id = target_inventory and i.deleted_at is null and s.deleted_at is null
  for update;
  store_id_value := inventory_row.store_id;
  if not found or not public.is_approved_member(store_id_value) then
    raise exception 'Nie znaleziono spisu lub brak uprawnien';
  end if;
  if inventory_row.status = 'archived' and not public.is_admin() then
    raise exception 'Archiwalny spis moze usunac tylko administrator';
  end if;

  summary := public.preview_inventory_deletion(target_inventory);
  perform set_config('app.allow_destructive_operation', 'true', true);
  perform set_config('app.allow_inventory_status', 'true', true);
  update inventories
  set deleted_at = deleted_at_value, deleted_by = auth.uid(), deletion_reason = trim(target_reason),
      updated_at = deleted_at_value
  where id = target_inventory;

  perform public.record_audit_event(
    case when inventory_row.status = 'active' then 'cancel' else 'soft_delete' end,
    'inventory', target_inventory, target_reason,
    summary || jsonb_build_object('deleted_at', deleted_at_value),
    recovery_until_value
  );
  return summary || jsonb_build_object('deleted_at', deleted_at_value, 'recovery_until', recovery_until_value);
end;
$$;

drop function if exists public.cancel_inventory(uuid);
create or replace function public.cancel_inventory(target_inventory uuid, target_reason text)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  return public.soft_delete_inventory(target_inventory, target_reason);
end;
$$;

drop function if exists public.delete_empty_active_inventory(uuid);
create or replace function public.delete_empty_active_inventory(target_inventory uuid, target_reason text)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  if exists (select 1 from inventory_items where inventory_id = target_inventory) then
    raise exception 'Spis nie jest pusty';
  end if;
  return public.soft_delete_inventory(target_inventory, target_reason);
end;
$$;

drop function if exists public.delete_archived_inventory(uuid);
create or replace function public.delete_archived_inventory(target_inventory uuid, target_reason text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  inventory_row public.inventories%rowtype;
  summary jsonb;
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  if length(trim(coalesce(target_reason, ''))) not between 1 and 500 then
    raise exception 'Powod usuniecia jest wymagany';
  end if;
  select * into inventory_row
  from inventories
  where id = target_inventory and status = 'archived' and deleted_at is null
  for update;
  if not found then
    raise exception 'Nie znaleziono aktywnego archiwalnego spisu';
  end if;

  summary := public.preview_inventory_deletion(target_inventory);
  perform public.record_audit_event(
    'hard_delete', 'inventory', target_inventory, trim(target_reason),
    summary || jsonb_build_object('permanently_deleted', true)
  );
  perform set_config('app.allow_destructive_operation', 'true', true);
  perform set_config('app.allow_inventory_status', 'true', true);
  perform set_config('app.allow_inventory_flag', 'true', true);
  delete from inventories where id = target_inventory;
  return summary || jsonb_build_object('permanently_deleted', true);
end;
$$;

create or replace function public.restore_deleted_store(target_store uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  store_row public.stores%rowtype;
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  select * into store_row from stores where id = target_store and deleted_at is not null for update;
  if not found then raise exception 'Nie znaleziono usunietego sklepu'; end if;
  if store_row.deleted_at + interval '14 days' <= now() then raise exception 'Okres odzyskiwania minal'; end if;

  perform set_config('app.allow_destructive_operation', 'true', true);
  update stores set deleted_at = null, deleted_by = null, deletion_reason = null where id = target_store;
  perform public.record_audit_event(
    'restore', 'store', target_store, 'Przywrocenie sklepu',
    jsonb_build_object('store_name', store_row.name)
  );
end;
$$;

create or replace function public.restore_deleted_inventory(target_inventory uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare inventory_row public.inventories%rowtype;
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  select * into inventory_row from inventories where id = target_inventory and deleted_at is not null for update;
  if not found then raise exception 'Nie znaleziono usunietego spisu'; end if;
  if inventory_row.deleted_at + interval '14 days' <= now() then raise exception 'Okres odzyskiwania minal'; end if;

  perform set_config('app.allow_destructive_operation', 'true', true);
  perform set_config('app.allow_inventory_status', 'true', true);
  update inventories set deleted_at = null, deleted_by = null, deletion_reason = null, updated_at = now()
  where id = target_inventory;
  perform public.record_audit_event(
    'restore', 'inventory', target_inventory, 'Przywrocenie spisu',
    jsonb_build_object('inventory_name', inventory_row.name, 'store_id', inventory_row.store_id)
  );
end;
$$;

create or replace function public.restore_deleted_item(target_item uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare item_row public.inventory_items%rowtype;
begin
  if not public.is_admin() then raise exception 'Brak uprawnien'; end if;
  select * into item_row from inventory_items where id = target_item and deleted_at is not null for update;
  if not found then raise exception 'Nie znaleziono usunietej pozycji'; end if;
  if item_row.deleted_at + interval '14 days' <= now() then raise exception 'Okres odzyskiwania minal'; end if;

  perform set_config('app.allow_destructive_operation', 'true', true);
  perform set_config('app.allow_inventory_flag', 'true', true);
  update inventory_items set deleted_at = null, deleted_by = null, deletion_reason = null, updated_at = now()
  where id = target_item;
  perform public.record_audit_event(
    'restore', 'item', target_item, 'Przywrocenie pozycji',
    jsonb_build_object('inventory_id', item_row.inventory_id, 'ean', item_row.ean, 'name', item_row.name)
  );
end;
$$;

create or replace function public.list_deleted_data()
returns table (
  entity_type text,
  entity_id uuid,
  name text,
  store_name text,
  status text,
  deleted_at timestamptz,
  recovery_until timestamptz,
  deleted_by text,
  reason text,
  item_count bigint,
  quantity_total bigint,
  value_total numeric,
  can_restore boolean
)
language sql security definer set search_path = public
as $$
  select 'store', s.id, s.name, null::text, null::text, s.deleted_at,
    s.deleted_at + interval '14 days',
    coalesce(nullif(trim(p.display_name), ''), p.email, 'Nieznany uzytkownik'),
    s.deletion_reason,
    coalesce((select count(*) from inventories i where i.store_id = s.id), 0),
    coalesce((select sum(ii.quantity) from inventory_items ii join inventories i on i.id = ii.inventory_id where i.store_id = s.id and ii.deleted_at is null), 0),
    coalesce((select sum(ii.quantity * ii.price) from inventory_items ii join inventories i on i.id = ii.inventory_id where i.store_id = s.id and ii.deleted_at is null), 0),
    s.deleted_at + interval '14 days' > now()
  from stores s
  left join profiles p on p.id = s.deleted_by
  where s.deleted_at is not null
  union all
  select 'inventory', i.id, i.name, s.name, i.status::text, i.deleted_at,
    i.deleted_at + interval '14 days',
    coalesce(nullif(trim(p.display_name), ''), p.email, 'Nieznany uzytkownik'),
    i.deletion_reason,
    (select count(*) from inventory_items ii where ii.inventory_id = i.id),
    coalesce((select sum(ii.quantity) from inventory_items ii where ii.inventory_id = i.id and ii.deleted_at is null), 0),
    coalesce((select sum(ii.quantity * ii.price) from inventory_items ii where ii.inventory_id = i.id and ii.deleted_at is null), 0),
    i.deleted_at + interval '14 days' > now()
  from inventories i
  join stores s on s.id = i.store_id
  left join profiles p on p.id = i.deleted_by
  where i.deleted_at is not null and s.deleted_at is null
  union all
  select 'item', ii.id, ii.name, s.name, null::text, ii.deleted_at,
    ii.deleted_at + interval '14 days',
    coalesce(nullif(trim(p.display_name), ''), p.email, 'Nieznany uzytkownik'),
    ii.deletion_reason,
    1::bigint, ii.quantity::bigint, (ii.quantity * ii.price)::numeric,
    ii.deleted_at + interval '14 days' > now()
  from inventory_items ii
  join inventories i on i.id = ii.inventory_id
  join stores s on s.id = i.store_id
  left join profiles p on p.id = ii.deleted_by
  where ii.deleted_at is not null and i.deleted_at is null and s.deleted_at is null
  order by deleted_at desc;
$$;

create or replace function public.purge_expired_inventories()
returns integer language plpgsql security definer set search_path = public
as $$
declare
  marked integer := 0;
  inventory_row record;
  summary jsonb;
  deleted_at_value timestamptz;
begin
  for inventory_row in
    select i.id, i.store_id, i.name, i.status, i.archived_at
    from inventories i
    join stores s on s.id = i.store_id
    where i.status = 'archived' and i.deleted_at is null
      and i.archived_at + make_interval(days => s.retention_days + 14) <= now()
    for update skip locked
  loop
    deleted_at_value := now();
    summary := jsonb_build_object(
      'inventory_id', inventory_row.id,
      'inventory_name', inventory_row.name,
      'store_id', inventory_row.store_id,
      'item_count', (select count(*) from inventory_items where inventory_id = inventory_row.id)
    );
    perform set_config('app.allow_destructive_operation', 'true', true);
    perform set_config('app.allow_inventory_status', 'true', true);
    update inventories
    set deleted_at = deleted_at_value, deletion_reason = 'Automatyczne przekroczenie retencji archiwum',
        updated_at = deleted_at_value
    where id = inventory_row.id;
    perform public.record_audit_event(
      'retention_delete', 'inventory', inventory_row.id,
      'Automatyczne przekroczenie retencji archiwum', summary,
      deleted_at_value + interval '14 days'
    );
    marked := marked + 1;
  end loop;
  return marked;
end;
$$;

create or replace function public.purge_expired_deleted_data()
returns integer language plpgsql security definer set search_path = public
as $$
declare
  removed integer := 0;
  target_id uuid;
begin
  perform set_config('app.allow_destructive_operation', 'true', true);
  perform set_config('app.allow_inventory_status', 'true', true);
  perform set_config('app.allow_inventory_flag', 'true', true);

  for target_id in
    select id from inventory_items
    where deleted_at is not null and deleted_at + interval '14 days' <= now()
    for update skip locked
  loop
    delete from inventory_items where id = target_id;
    removed := removed + 1;
  end loop;

  for target_id in
    select id from inventories
    where deleted_at is not null and deleted_at + interval '14 days' <= now()
    for update skip locked
  loop
    delete from inventories where id = target_id;
    removed := removed + 1;
  end loop;

  for target_id in
    select id from stores
    where deleted_at is not null and deleted_at + interval '14 days' <= now()
    for update skip locked
  loop
    delete from stores where id = target_id;
    removed := removed + 1;
  end loop;

  return removed;
end;
$$;

create or replace function public.protect_r3_destructive_fields()
returns trigger language plpgsql
as $$
begin
  if tg_op = 'DELETE'
     and coalesce(current_setting('app.allow_destructive_operation', true), '') <> 'true' then
    raise exception 'Fizyczne usuwanie jest zablokowane. Uzyj operacji odzyskiwalnej';
  end if;
  if tg_op = 'UPDATE'
     and (
       new.deleted_at is distinct from old.deleted_at
       or new.deleted_by is distinct from old.deleted_by
       or new.deletion_reason is distinct from old.deletion_reason
     )
     and coalesce(current_setting('app.allow_destructive_operation', true), '') <> 'true' then
    raise exception 'Zmiana statusu usuniecia wymaga operacji audytowanej';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists stores_protect_r3_destructive_fields on public.stores;
create trigger stores_protect_r3_destructive_fields
before update or delete on public.stores
for each row execute function public.protect_r3_destructive_fields();

drop trigger if exists inventories_protect_r3_destructive_fields on public.inventories;
create trigger inventories_protect_r3_destructive_fields
before update or delete on public.inventories
for each row execute function public.protect_r3_destructive_fields();

drop trigger if exists inventory_items_protect_r3_destructive_fields on public.inventory_items;
create trigger inventory_items_protect_r3_destructive_fields
before update or delete on public.inventory_items
for each row execute function public.protect_r3_destructive_fields();

drop policy if exists stores_authenticated_read on public.stores;
create policy stores_authenticated_read on public.stores
for select to authenticated using (deleted_at is null);
drop policy if exists stores_admin_write on public.stores;
drop policy if exists stores_admin_insert on public.stores;
create policy stores_admin_insert on public.stores
for insert to authenticated with check (public.is_admin() and deleted_at is null);
drop policy if exists stores_admin_update on public.stores;
create policy stores_admin_update on public.stores
for update to authenticated using (public.is_admin() and deleted_at is null)
with check (public.is_admin() and deleted_at is null);

drop policy if exists memberships_self_or_admin_read on public.store_memberships;
create policy memberships_self_or_admin_read on public.store_memberships
for select to authenticated using (
  (user_id = auth.uid() or public.is_admin())
  and (public.is_admin() or exists (select 1 from stores s where s.id = store_id and s.deleted_at is null))
);

drop policy if exists prices_member_read on public.store_prices;
create policy prices_member_read on public.store_prices
for select using (
  public.is_approved_member(store_id)
  and exists (select 1 from stores s where s.id = store_id and s.deleted_at is null)
);
drop policy if exists prices_member_write on public.store_prices;
create policy prices_member_write on public.store_prices
for all using (
  public.is_approved_member(store_id)
  and exists (select 1 from stores s where s.id = store_id and s.deleted_at is null)
) with check (
  public.is_approved_member(store_id)
  and exists (select 1 from stores s where s.id = store_id and s.deleted_at is null)
);

drop policy if exists inventories_member_read on public.inventories;
create policy inventories_member_read on public.inventories
for select using (deleted_at is null and public.is_approved_member(store_id));
drop policy if exists inventories_member_insert on public.inventories;
create policy inventories_member_insert on public.inventories
for insert with check (deleted_at is null and public.is_approved_member(store_id) and created_by = auth.uid());
drop policy if exists inventories_member_update on public.inventories;
create policy inventories_member_update on public.inventories
for update using (deleted_at is null and public.is_approved_member(store_id))
with check (deleted_at is null and public.is_approved_member(store_id));

drop policy if exists items_member_read on public.inventory_items;
create policy items_member_read on public.inventory_items
for select using (
  deleted_at is null and exists (
    select 1 from inventories i
    join stores s on s.id = i.store_id
    where i.id = inventory_id and i.deleted_at is null and s.deleted_at is null
      and public.is_approved_member(i.store_id)
  )
);
drop policy if exists items_member_write on public.inventory_items;
drop policy if exists items_member_insert on public.inventory_items;
create policy items_member_insert on public.inventory_items
for insert with check (
  deleted_at is null and exists (
    select 1 from inventories i
    join stores s on s.id = i.store_id
    where i.id = inventory_id and i.deleted_at is null and s.deleted_at is null
      and public.is_approved_member(i.store_id)
  )
);

revoke delete on table public.stores, public.inventories, public.inventory_items from public, anon, authenticated;

create or replace function public.sync_inventory(payload jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid := (payload->>'store_id')::uuid;
  target_inventory uuid := (payload->>'id')::uuid;
  existing_status public.inventory_status;
  existing_deleted_at timestamptz;
begin
  if not public.is_approved_member(target_store)
     or exists (select 1 from stores where id = target_store and deleted_at is not null) then
    raise exception 'Brak uprawnien';
  end if;
  select status, deleted_at into existing_status, existing_deleted_at from inventories where id = target_inventory;
  if existing_deleted_at is not null then raise exception 'Spis jest usuniety'; end if;
  if existing_status = 'archived' and not public.is_admin() then raise exception 'Archiwalny spis jest tylko do odczytu'; end if;
  if existing_status = 'archived' then perform set_config('app.allow_inventory_status', 'true', true); end if;

  insert into inventories (id, store_id, name, status, created_at, created_by, updated_at)
  values (
    target_inventory, target_store, trim(payload->>'name'), 'active',
    (payload->>'created_at')::timestamptz, auth.uid(), (payload->>'updated_at')::timestamptz
  )
  on conflict (id) do update set name = excluded.name, updated_at = excluded.updated_at
  where inventories.store_id = excluded.store_id
    and inventories.deleted_at is null
    and (inventories.status = 'active' or (inventories.status = 'archived' and public.is_admin()))
    and excluded.updated_at >= inventories.updated_at;
end;
$$;

create or replace function public.sync_inventory_item(payload jsonb)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_inventory uuid := (payload->>'inventory_id')::uuid;
  target_store uuid;
  target_status public.inventory_status;
  target_inventory_deleted_at timestamptz;
  existing_item public.inventory_items%rowtype;
  changed_at timestamptz := (payload->>'updated_at')::timestamptz;
  deleted_at_value timestamptz := nullif(payload->>'deleted_at', '')::timestamptz;
  reason_value text := nullif(trim(payload->>'deletion_reason'), '');
begin
  select i.store_id, i.status, i.deleted_at
    into target_store, target_status, target_inventory_deleted_at
  from inventories i
  join stores s on s.id = i.store_id
  where i.id = target_inventory and s.deleted_at is null;
  if target_store is null or target_inventory_deleted_at is not null or not public.is_approved_member(target_store) then
    raise exception 'Brak uprawnien';
  end if;
  if target_status = 'archived' and not public.is_admin() then raise exception 'Archiwalny spis jest tylko do odczytu'; end if;
  if target_status = 'archived' then perform set_config('app.allow_inventory_flag', 'true', true); end if;

  select * into existing_item from inventory_items where id = (payload->>'id')::uuid and inventory_id = target_inventory for update;
  if deleted_at_value is not null then
    reason_value := coalesce(reason_value, 'Usuniecie pozycji z poprzedniej wersji aplikacji');
    if not found then raise exception 'Nie znaleziono pozycji'; end if;
    if existing_item.deleted_at is not null then
      if existing_item.deleted_at = deleted_at_value then return; end if;
      if changed_at < existing_item.updated_at then return; end if;
    end if;
    perform set_config('app.allow_destructive_operation', 'true', true);
    update inventory_items
    set deleted_at = deleted_at_value, deleted_by = auth.uid(), deletion_reason = reason_value, updated_at = changed_at
    where id = existing_item.id and changed_at >= updated_at;
    if found then
      perform public.record_audit_event(
        'soft_delete', 'item', existing_item.id, reason_value,
        jsonb_build_object('inventory_id', target_inventory, 'store_id', target_store, 'ean', existing_item.ean, 'name', existing_item.name, 'quantity', existing_item.quantity, 'price', existing_item.price),
        deleted_at_value + interval '14 days',
        'item-delete:' || existing_item.id::text || ':' || deleted_at_value::text
      );
    end if;
    return;
  end if;

  if found and existing_item.deleted_at is not null then raise exception 'Pozycja jest usunieta'; end if;
  insert into catalog_products (ean, name, category_id, updated_at, updated_by)
  values (payload->>'ean', trim(payload->>'name'), (payload->>'category_id')::uuid, changed_at, auth.uid())
  on conflict (ean) do update set name = excluded.name, category_id = excluded.category_id, updated_at = excluded.updated_at, updated_by = auth.uid()
  where excluded.updated_at >= catalog_products.updated_at;

  insert into store_prices (store_id, ean, price, updated_at, updated_by)
  values (target_store, payload->>'ean', (payload->>'price')::numeric, changed_at, auth.uid())
  on conflict (store_id, ean) do update set price = excluded.price, updated_at = excluded.updated_at, updated_by = auth.uid()
  where excluded.updated_at >= store_prices.updated_at;

  insert into inventory_items (id, inventory_id, ean, name, category_id, quantity, price, created_at, updated_at, deleted_at, deleted_by, deletion_reason)
  values (
    (payload->>'id')::uuid, target_inventory, payload->>'ean', trim(payload->>'name'),
    (payload->>'category_id')::uuid, (payload->>'quantity')::integer, (payload->>'price')::numeric,
    (payload->>'created_at')::timestamptz, changed_at, null, null, null
  )
  on conflict (id) do update set
    ean = excluded.ean, name = excluded.name, category_id = excluded.category_id, quantity = excluded.quantity,
    price = excluded.price, updated_at = excluded.updated_at, deleted_at = null, deleted_by = null, deletion_reason = null
  where excluded.updated_at >= inventory_items.updated_at and inventory_items.deleted_at is null;
end;
$$;

revoke all on function public.record_audit_event(text, text, uuid, text, jsonb, timestamptz, text) from public, anon, authenticated;
revoke all on function public.soft_delete_store(uuid, text, text) from public, anon;
revoke all on function public.soft_delete_inventory(uuid, text) from public, anon;
revoke all on function public.preview_store_deletion(uuid) from public, anon;
revoke all on function public.preview_inventory_deletion(uuid) from public, anon;
revoke all on function public.restore_deleted_store(uuid) from public, anon;
revoke all on function public.restore_deleted_inventory(uuid) from public, anon;
revoke all on function public.restore_deleted_item(uuid) from public, anon;
revoke all on function public.list_deleted_data() from public, anon;
revoke all on function public.cancel_inventory(uuid, text) from public, anon;
revoke all on function public.delete_empty_active_inventory(uuid, text) from public, anon;
revoke all on function public.delete_archived_inventory(uuid, text) from public, anon;
revoke all on function public.purge_expired_inventories() from public, anon, authenticated;
revoke all on function public.purge_expired_deleted_data() from public, anon, authenticated;

grant execute on function public.preview_store_deletion(uuid) to authenticated;
grant execute on function public.preview_inventory_deletion(uuid) to authenticated;
grant execute on function public.soft_delete_store(uuid, text, text) to authenticated;
grant execute on function public.soft_delete_inventory(uuid, text) to authenticated;
grant execute on function public.restore_deleted_store(uuid) to authenticated;
grant execute on function public.restore_deleted_inventory(uuid) to authenticated;
grant execute on function public.restore_deleted_item(uuid) to authenticated;
grant execute on function public.list_deleted_data() to authenticated;
grant execute on function public.cancel_inventory(uuid, text) to authenticated;
grant execute on function public.delete_empty_active_inventory(uuid, text) to authenticated;
grant execute on function public.delete_archived_inventory(uuid, text) to authenticated;
grant execute on function public.sync_inventory(jsonb) to authenticated;
grant execute on function public.sync_inventory_item(jsonb) to authenticated;

notify pgrst, 'reload schema';

-- Supabase pg_cron: uruchom po instalacji:
-- select cron.schedule('spisownik-r3-retention', '15 3 * * *', $$select public.purge_expired_inventories(); select public.purge_expired_deleted_data();$$);

-- Ponowne kontrole sprawdzonych Transakcji oraz sklepowy spis testerow.
-- Uruchom po rpc_repair_migration.sql. Migracja jest idempotentna.

-- ===== Transakcje: ponowne kontrole =====

alter table public.stores
add column if not exists transaction_recheck_interval_days integer not null default 30;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'stores_transaction_recheck_interval_valid' and conrelid = 'public.stores'::regclass
  ) then
    alter table public.stores add constraint stores_transaction_recheck_interval_valid
      check (transaction_recheck_interval_days between 1 and 365);
  end if;
end;
$$;

alter table public.suspicious_transactions add column if not exists last_checked_at timestamptz;
alter table public.suspicious_transactions add column if not exists last_checked_by_name text;
alter table public.suspicious_transactions add column if not exists recheck_stopped_at timestamptz;
alter table public.suspicious_transactions add column if not exists recheck_stopped_by_name text;

update public.suspicious_transactions
set last_checked_at = checked_at, last_checked_by_name = checked_by_name
where checked_at is not null and last_checked_at is null;

create table if not exists public.suspicious_transaction_checks (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.suspicious_transactions(id) on delete cascade,
  checked_at timestamptz not null default now(),
  checked_by uuid references public.profiles(id) on delete set null,
  checked_by_name text not null
);

create index if not exists suspicious_transaction_checks_transaction
on public.suspicious_transaction_checks (transaction_id, checked_at desc);

insert into public.suspicious_transaction_checks (transaction_id, checked_at, checked_by, checked_by_name)
select t.id, t.checked_at, t.checked_by, t.checked_by_name
from public.suspicious_transactions t
where t.checked_at is not null
  and not exists (select 1 from public.suspicious_transaction_checks c where c.transaction_id = t.id);

alter table public.suspicious_transaction_checks enable row level security;

drop policy if exists suspicious_transaction_checks_member_read on public.suspicious_transaction_checks;
create policy suspicious_transaction_checks_member_read on public.suspicious_transaction_checks
for select to authenticated using (
  exists (
    select 1 from public.suspicious_transactions t
    where t.id = transaction_id and is_approved_member(t.store_id)
  )
);

create or replace function public.check_suspicious_transaction(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  checker_name text;
begin
  select store_id into target_store from suspicious_transactions where id = target_id and checked_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub wpis zostal juz sprawdzony'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into checker_name from profiles where id = auth.uid();
  update suspicious_transactions
  set checked_at = now(), checked_by = auth.uid(), checked_by_name = checker_name,
      last_checked_at = now(), last_checked_by_name = checker_name
  where id = target_id;
  insert into suspicious_transaction_checks (transaction_id, checked_by, checked_by_name)
  values (target_id, auth.uid(), checker_name);
end;
$$;

create or replace function public.recheck_suspicious_transaction(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  checker_name text;
begin
  select store_id into target_store from suspicious_transactions where id = target_id and checked_at is not null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub wpis nie byl jeszcze sprawdzony'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into checker_name from profiles where id = auth.uid();
  insert into suspicious_transaction_checks (transaction_id, checked_by, checked_by_name)
  values (target_id, auth.uid(), checker_name);
  update suspicious_transactions
  set last_checked_at = now(), last_checked_by_name = checker_name,
      recheck_stopped_at = null, recheck_stopped_by_name = null
  where id = target_id;
end;
$$;

create or replace function public.stop_suspicious_transaction_rechecks(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  author_name text;
begin
  select store_id into target_store from suspicious_transactions
  where id = target_id and checked_at is not null and recheck_stopped_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub przypomnienia sa juz wylaczone'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into author_name from profiles where id = auth.uid();
  update suspicious_transactions set recheck_stopped_at = now(), recheck_stopped_by_name = author_name where id = target_id;
end;
$$;

drop function if exists public.update_store_settings(uuid, text, integer, integer);

create or replace function public.update_store_settings(
  target_store uuid,
  target_name text,
  target_retention_days integer,
  target_recidivism_default_interval_days integer,
  target_transaction_recheck_interval_days integer
)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not is_admin() then raise exception 'Brak uprawnien'; end if;
  if length(trim(coalesce(target_name, ''))) not between 1 and 80 then raise exception 'Podaj prawidlowa nazwe sklepu'; end if;
  if target_retention_days not between 1 and 365 then raise exception 'Retencja musi wynosic od 1 do 365 dni'; end if;
  if target_recidivism_default_interval_days not between 1 and target_retention_days then
    raise exception 'Domyslny okres Recydywy musi miescic sie w retencji sklepu';
  end if;
  if target_transaction_recheck_interval_days is null or target_transaction_recheck_interval_days not between 1 and 365 then
    raise exception 'Okres ponownej kontroli transakcji musi wynosic od 1 do 365 dni';
  end if;
  update stores
  set name = trim(target_name),
      retention_days = target_retention_days,
      recidivism_default_interval_days = target_recidivism_default_interval_days,
      transaction_recheck_interval_days = target_transaction_recheck_interval_days
  where id = target_store;
  if not found then raise exception 'Nie znaleziono sklepu'; end if;
end;
$$;

-- ===== Testery =====

create table if not exists public.testers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  ean text not null check (length(trim(ean)) between 1 and 32),
  name text not null check (length(trim(name)) between 1 and 200),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text not null,
  removed_at timestamptz,
  removed_by uuid references public.profiles(id) on delete set null,
  removed_by_name text
);

create unique index if not exists testers_active_ean
on public.testers (store_id, trim(ean))
where removed_at is null;

create table if not exists public.tester_checks (
  id uuid primary key default gen_random_uuid(),
  tester_id uuid not null references public.testers(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  check_date date not null,
  status text not null check (status in ('present', 'missing')),
  checked_at timestamptz not null default now(),
  checked_by uuid references public.profiles(id) on delete set null,
  checked_by_name text not null,
  archive_verified_at timestamptz,
  archive_verified_by uuid references public.profiles(id) on delete set null,
  archive_verified_by_name text,
  archive_note text check (archive_note is null or length(archive_note) <= 500),
  unique (tester_id, check_date),
  check (archive_verified_at is null or status = 'missing')
);

create index if not exists tester_checks_store_date
on public.tester_checks (store_id, check_date desc);

alter table public.testers enable row level security;
alter table public.tester_checks enable row level security;

drop policy if exists testers_member_read on public.testers;
create policy testers_member_read on public.testers
for select to authenticated using (is_approved_member(store_id));

drop policy if exists tester_checks_member_read on public.tester_checks;
create policy tester_checks_member_read on public.tester_checks
for select to authenticated using (is_approved_member(store_id));

create or replace function public.add_tester(target_store uuid, target_ean text, target_name text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  new_id uuid;
  author_name text;
begin
  if not is_approved_member(target_store) then raise exception 'Brak uprawnien do sklepu'; end if;
  if length(trim(coalesce(target_ean, ''))) not between 1 and 32 then raise exception 'Podaj prawidlowy EAN'; end if;
  if length(trim(coalesce(target_name, ''))) not between 1 and 200 then raise exception 'Podaj nazwe produktu'; end if;
  if exists (select 1 from testers where store_id = target_store and trim(ean) = trim(target_ean) and removed_at is null) then
    raise exception 'Ten tester jest juz na liscie sklepu';
  end if;
  select coalesce(nullif(trim(display_name), ''), email) into author_name from profiles where id = auth.uid();
  insert into testers (store_id, ean, name, created_by, created_by_name)
  values (target_store, trim(target_ean), trim(target_name), auth.uid(), author_name)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.update_tester(target_id uuid, target_ean text, target_name text)
returns void language plpgsql security definer set search_path = public
as $$
declare target_store uuid;
begin
  select store_id into target_store from testers where id = target_id and removed_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub tester zostal usuniety'; end if;
  if length(trim(coalesce(target_ean, ''))) not between 1 and 32 then raise exception 'Podaj prawidlowy EAN'; end if;
  if length(trim(coalesce(target_name, ''))) not between 1 and 200 then raise exception 'Podaj nazwe produktu'; end if;
  if exists (
    select 1 from testers
    where id <> target_id and store_id = target_store and trim(ean) = trim(target_ean) and removed_at is null
  ) then raise exception 'Ten tester jest juz na liscie sklepu'; end if;
  update testers set ean = trim(target_ean), name = trim(target_name) where id = target_id;
end;
$$;

create or replace function public.remove_tester(target_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  author_name text;
begin
  select store_id into target_store from testers where id = target_id and removed_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub tester zostal juz usuniety'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into author_name from profiles where id = auth.uid();
  update testers set removed_at = now(), removed_by = auth.uid(), removed_by_name = author_name where id = target_id;
end;
$$;

drop function if exists public.set_tester_check(uuid, text);

create or replace function public.set_tester_check(target_tester uuid, target_status text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  checker_name text;
  saved_id uuid;
  today_warsaw date := timezone('Europe/Warsaw', now())::date;
begin
  if target_status not in ('present', 'missing') then raise exception 'Nieprawidlowy status testera'; end if;
  select store_id into target_store from testers where id = target_tester and removed_at is null;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub tester zostal usuniety'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into checker_name from profiles where id = auth.uid();
  insert into tester_checks (tester_id, store_id, check_date, status, checked_by, checked_by_name)
  values (target_tester, target_store, today_warsaw, target_status, auth.uid(), checker_name)
  on conflict (tester_id, check_date) do update
  set status = excluded.status,
      checked_at = now(),
      checked_by = excluded.checked_by,
      checked_by_name = excluded.checked_by_name,
      archive_verified_at = case when excluded.status = 'present' then null else tester_checks.archive_verified_at end,
      archive_verified_by = case when excluded.status = 'present' then null else tester_checks.archive_verified_by end,
      archive_verified_by_name = case when excluded.status = 'present' then null else tester_checks.archive_verified_by_name end,
      archive_note = case when excluded.status = 'present' then null else tester_checks.archive_note end
  returning id into saved_id;
  return saved_id;
end;
$$;

create or replace function public.verify_tester_archive(target_check uuid, target_note text)
returns void language plpgsql security definer set search_path = public
as $$
declare
  target_store uuid;
  author_name text;
begin
  select store_id into target_store from tester_checks
  where id = target_check and status = 'missing' and archive_verified_at is null for update;
  if target_store is null or not is_approved_member(target_store) then raise exception 'Brak uprawnien lub brak zostal juz zweryfikowany'; end if;
  if target_note is not null and length(target_note) > 500 then raise exception 'Notatka jest za dluga'; end if;
  select coalesce(nullif(trim(display_name), ''), email) into author_name from profiles where id = auth.uid();
  update tester_checks
  set archive_verified_at = now(), archive_verified_by = auth.uid(), archive_verified_by_name = author_name,
      archive_note = nullif(trim(coalesce(target_note, '')), '')
  where id = target_check;
end;
$$;

revoke all on function public.check_suspicious_transaction(uuid) from public, anon;
revoke all on function public.recheck_suspicious_transaction(uuid) from public, anon;
revoke all on function public.stop_suspicious_transaction_rechecks(uuid) from public, anon;
revoke all on function public.update_store_settings(uuid, text, integer, integer, integer) from public, anon;
revoke all on function public.add_tester(uuid, text, text) from public, anon;
revoke all on function public.update_tester(uuid, text, text) from public, anon;
revoke all on function public.remove_tester(uuid) from public, anon;
revoke all on function public.set_tester_check(uuid, text) from public, anon;
revoke all on function public.verify_tester_archive(uuid, text) from public, anon;

grant execute on function public.check_suspicious_transaction(uuid) to authenticated;
grant execute on function public.recheck_suspicious_transaction(uuid) to authenticated;
grant execute on function public.stop_suspicious_transaction_rechecks(uuid) to authenticated;
grant execute on function public.update_store_settings(uuid, text, integer, integer, integer) to authenticated;
grant execute on function public.add_tester(uuid, text, text) to authenticated;
grant execute on function public.update_tester(uuid, text, text) to authenticated;
grant execute on function public.remove_tester(uuid) to authenticated;
grant execute on function public.set_tester_check(uuid, text) to authenticated;
grant execute on function public.verify_tester_archive(uuid, text) to authenticated;

notify pgrst, 'reload schema';
