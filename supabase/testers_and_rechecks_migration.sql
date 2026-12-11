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
