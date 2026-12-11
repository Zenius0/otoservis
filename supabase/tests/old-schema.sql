-- UstaTakip: çoklu dükkan (multi-tenant) şeması
-- Supabase panelinde SQL Editor'e yapıştırıp çalıştırın. Tekrar çalıştırılabilir.


-- Dükkanlar: her kullanıcı hesabı tek bir dükkana sahiptir.
create table if not exists public.shops (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) > 0),
  created_at  timestamptz not null default now()
);

create table if not exists public.vehicles (
  id             uuid primary key default gen_random_uuid(),
  shop_id        uuid not null references public.shops (id) on delete cascade,
  plate          text not null,
  customer_name  text not null,
  salutation     text not null default 'Bey' check (salutation in ('Bey', 'Hanım')),
  phone          text not null,
  created_at     timestamptz not null default now(),
  unique (shop_id, plate),
  unique (id, shop_id)
);

-- Şemanın önceki sürümünü çalıştırmış olanlar için:
alter table public.vehicles add column if not exists
  salutation text not null default 'Bey' check (salutation in ('Bey', 'Hanım'));
drop function if exists public.save_service(text, text, text, text[], text, date);

create table if not exists public.service_records (
  id                 uuid primary key default gen_random_uuid(),
  shop_id            uuid not null references public.shops (id) on delete cascade,
  vehicle_id         uuid not null,
  services           text[] not null default '{}',
  note               text not null default '',
  service_date       timestamptz not null default now(),
  next_service_date  date,
  reminder_sent_at   timestamptz,
  -- Bileşik anahtar: kayıt, başka bir dükkanın aracına bağlanamaz.
  foreign key (vehicle_id, shop_id) references public.vehicles (id, shop_id) on delete cascade
);

create index if not exists service_records_vehicle_idx
  on public.service_records (vehicle_id, service_date desc);
create index if not exists service_records_next_idx
  on public.service_records (shop_id, next_service_date);

-- Row Level Security: herkes yalnızca kendi dükkanının verisini görür ve değiştirir.
alter table public.shops           enable row level security;
alter table public.vehicles        enable row level security;
alter table public.service_records enable row level security;

drop policy if exists "shops_owner" on public.shops;
create policy "shops_owner" on public.shops
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "vehicles_own_shop" on public.vehicles;
create policy "vehicles_own_shop" on public.vehicles
  for all to authenticated
  using (shop_id in (select id from public.shops where owner_id = auth.uid()))
  with check (shop_id in (select id from public.shops where owner_id = auth.uid()));

drop policy if exists "service_records_own_shop" on public.service_records;
create policy "service_records_own_shop" on public.service_records
  for all to authenticated
  using (shop_id in (select id from public.shops where owner_id = auth.uid()))
  with check (shop_id in (select id from public.shops where owner_id = auth.uid()));

revoke all on public.shops, public.vehicles, public.service_records from anon;
grant select, insert, update, delete
  on public.shops, public.vehicles, public.service_records to authenticated;

-- Aracı (yoksa) oluşturup servis kaydını tek işlemde ekler.
-- security invoker: RLS politikaları burada da geçerlidir.
create or replace function public.save_service(
  p_plate              text,
  p_customer_name      text,
  p_salutation         text,
  p_phone              text,
  p_services           text[],
  p_note               text,
  p_next_service_date  date
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_shop_id     uuid;
  v_vehicle_id  uuid;
  v_record_id   uuid;
begin
  select id into v_shop_id from shops where owner_id = auth.uid();
  if v_shop_id is null then
    raise exception 'Dükkan bulunamadı';
  end if;

  insert into vehicles (shop_id, plate, customer_name, salutation, phone)
  values (v_shop_id, p_plate, p_customer_name, p_salutation, p_phone)
  on conflict (shop_id, plate)
  do update set customer_name = excluded.customer_name,
                salutation = excluded.salutation,
                phone = excluded.phone
  returning id into v_vehicle_id;

  insert into service_records (shop_id, vehicle_id, services, note, next_service_date)
  values (v_shop_id, v_vehicle_id, p_services, p_note, p_next_service_date)
  returning id into v_record_id;

  return v_record_id;
end;
$$;

revoke all on function public.save_service(text, text, text, text, text[], text, date) from public, anon;
grant execute on function public.save_service(text, text, text, text, text[], text, date) to authenticated;
