-- UstaTakip: çoklu dükkan (multi-tenant) şeması
-- Supabase panelinde SQL Editor'e yapıştırıp çalıştırın.
-- Tekrar çalıştırılabilir; önceki sürümü kurmuş olanların verisi korunur.

-- ---------- Tablolar ----------

-- 16 karakter (64 bit) rastgele davet kodu
create or replace function public.new_invite_code() returns text
language sql volatile as $$
  select upper(substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 16))
$$;

create table if not exists public.shops (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) > 0),
  created_at  timestamptz not null default now()
);
-- Önceki sürümde owner_id tekildi; artık bir kişi birden fazla dükkanın (şube) sahibi olabilir.
alter table public.shops drop constraint if exists shops_owner_id_key;
alter table public.shops add column if not exists custom_services text[] not null default '{}';
-- Saklama süresi (yıl): süresi dolan servis kayıtları dükkan sahibi uygulamayı açınca silinir.
-- Hukukçunun belirleyeceği süreye göre değiştirin.
alter table public.shops add column if not exists retention_years integer not null default 10
  check (retention_years between 1 and 30);

-- Veri işleme sözleşmesi kabulü: sürüm ve zaman damgası sunucuda yazılır (istemci sahteleyemez).
alter table public.shops
  add column if not exists dpa_version     text,
  add column if not exists dpa_accepted_at timestamptz,
  add column if not exists dpa_accepted_by uuid;

create or replace function public.shops_dpa_stamp() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    -- Kabul geri alınamaz; yalnızca yeni sürüm kabulü damgalanır.
    new.dpa_version := coalesce(new.dpa_version, old.dpa_version);
    if new.dpa_version is not distinct from old.dpa_version then
      new.dpa_accepted_at := old.dpa_accepted_at;
      new.dpa_accepted_by := old.dpa_accepted_by;
      return new;
    end if;
  end if;
  if new.dpa_version is not null then
    new.dpa_accepted_at := now();
    new.dpa_accepted_by := auth.uid();
  end if;
  return new;
end;
$$;
drop trigger if exists shops_dpa on public.shops;
create trigger shops_dpa before insert or update on public.shops
  for each row execute function public.shops_dpa_stamp();

-- Dükkanda çalışanlar. Her hesap tek dükkana bağlıdır.
create table if not exists public.shop_members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  shop_id     uuid not null references public.shops (id) on delete cascade,
  name        text not null default '',
  role        text not null check (role in ('usta', 'cirak')),
  created_at  timestamptz not null default now()
);

-- Bir hesap birden fazla dükkana bağlı olabilir; hangisinde çalıştığı active_shop'ta tutulur.
alter table public.shop_members drop constraint if exists shop_members_pkey;
alter table public.shop_members add primary key (user_id, shop_id);

create table if not exists public.active_shop (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  shop_id  uuid not null references public.shops (id) on delete cascade
);
alter table public.active_shop enable row level security;
revoke all on public.active_shop from anon, authenticated;

-- Davet kodu ayrı tabloda: yalnızca dükkan sahibi görebilir.
create table if not exists public.shop_invites (
  shop_id  uuid primary key references public.shops (id) on delete cascade,
  code     text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
);

alter table public.shop_invites
  add column if not exists expires_at timestamptz not null default now() + interval '7 days';
alter table public.shop_invites alter column code set default public.new_invite_code();
-- Eski (12 karakterlik) kodları yenile
update public.shop_invites set code = public.new_invite_code(), expires_at = now() + interval '7 days'
  where length(code) < 16;

-- Yanlış kod denemeleri (kaba kuvveti sınırlamak için). Hiçbir istemci erişemez.
create table if not exists public.join_attempts (
  user_id  uuid not null,
  at       timestamptz not null default now()
);
create index if not exists join_attempts_idx on public.join_attempts (user_id, at);
alter table public.join_attempts enable row level security;
revoke all on public.join_attempts from anon, authenticated;

create table if not exists public.vehicles (
  id             uuid primary key default gen_random_uuid(),
  shop_id        uuid not null references public.shops (id) on delete cascade,
  plate          text not null,
  customer_name  text not null,
  phone          text not null,
  created_at     timestamptz not null default now(),
  unique (shop_id, plate),
  unique (id, shop_id)
);
alter table public.vehicles
  add column if not exists salutation  text not null default 'Bey' check (salutation in ('Bey', 'Hanım')),
  add column if not exists brand       text not null default '',
  add column if not exists model       text not null default '',
  add column if not exists year        text not null default '',
  add column if not exists no_messages boolean not null default false;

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
alter table public.service_records
  add column if not exists km     integer check (km >= 0),
  add column if not exists price  integer check (price >= 0),
  add column if not exists paid   integer not null default 0 check (paid >= 0),
  add column if not exists status text not null default 'teslim'
    check (status in ('bekliyor', 'yapiliyor', 'hazir', 'teslim')),
  add column if not exists photos text[] not null default '{}',
  add column if not exists parts  text not null default '',
  add column if not exists next_km integer check (next_km >= 0);

create index if not exists service_records_vehicle_idx
  on public.service_records (vehicle_id, service_date desc);
create index if not exists service_records_next_idx
  on public.service_records (shop_id, next_service_date);

-- ---------- Üyelik ----------

-- security definer: politikalar içinde kullanıldığında kendi kendini tetiklemez.
-- Çalışılan (aktif) dükkan: seçili olan, yoksa en eski üyelik.
create or replace function public.my_shop_id() returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select a.shop_id from active_shop a
       join shop_members m on m.user_id = a.user_id and m.shop_id = a.shop_id
      where a.user_id = auth.uid()),
    (select shop_id from shop_members where user_id = auth.uid() order by created_at, shop_id limit 1))
$$;

-- Hesabın bağlı olduğu dükkanlar ve aktif olan.
create or replace function public.my_shops()
returns table (id uuid, name text, role text, dpa_version text, active boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, m.role, s.dpa_version, s.id = my_shop_id()
  from shop_members m join shops s on s.id = m.shop_id
  where m.user_id = auth.uid()
  order by s.created_at, s.id
$$;

create or replace function public.switch_shop(p_shop uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from shop_members where user_id = auth.uid() and shop_id = p_shop) then
    raise exception 'Bu dükkana erişiminiz yok';
  end if;
  insert into active_shop (user_id, shop_id) values (auth.uid(), p_shop)
  on conflict (user_id) do update set shop_id = excluded.shop_id;
end;
$$;

create or replace function public.is_shop_owner(p_shop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from shops where id = p_shop and owner_id = auth.uid())
$$;

create or replace function public.on_shop_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into shop_members (user_id, shop_id, name, role) values (new.owner_id, new.id, 'Usta', 'usta');
  insert into shop_invites (shop_id) values (new.id);
  insert into active_shop (user_id, shop_id) values (new.owner_id, new.id)
  on conflict (user_id) do update set shop_id = excluded.shop_id;
  return new;
end;
$$;

drop trigger if exists shop_created on public.shops;
create trigger shop_created after insert on public.shops
  for each row execute function public.on_shop_created();

-- Önceki sürümde açılmış dükkanlar
insert into public.shop_members (user_id, shop_id, name, role)
  select owner_id, id, 'Usta', 'usta' from public.shops on conflict (user_id, shop_id) do nothing;
insert into public.shop_invites (shop_id) select id from public.shops on conflict (shop_id) do nothing;

-- Sonuç: 'ok', 'gecersiz' (yanlış veya süresi dolmuş kod) veya 'cok_deneme'.
-- Yanlış denemenin kaydı kalsın diye hata fırlatmak yerine metin döner.
-- Başarılı katılımdan sonra kod yenilenir (tek kullanımlık).
drop function if exists public.join_shop(text, text);
create or replace function public.join_shop(p_code text, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_shop uuid;
begin
  if auth.uid() is null then raise exception 'Giriş yapılmamış'; end if;

  delete from join_attempts where at < now() - interval '1 day';
  if (select count(*) from join_attempts where user_id = auth.uid() and at > now() - interval '1 hour') >= 5 then
    return 'cok_deneme';
  end if;

  select shop_id into v_shop from shop_invites
    where code = upper(trim(p_code)) and expires_at > now();
  if v_shop is null then
    insert into join_attempts (user_id) values (auth.uid());
    return 'gecersiz';
  end if;

  -- Zaten üye (ör. kendi dükkanının kodu): hiçbir şey değişmez, kod harcanmaz.
  if exists (select 1 from shop_members where user_id = auth.uid() and shop_id = v_shop) then
    insert into active_shop (user_id, shop_id) values (auth.uid(), v_shop)
    on conflict (user_id) do update set shop_id = excluded.shop_id;
    return 'ok';
  end if;
  insert into shop_members (user_id, shop_id, name, role) values (auth.uid(), v_shop, trim(p_name), 'cirak');
  insert into active_shop (user_id, shop_id) values (auth.uid(), v_shop)
  on conflict (user_id) do update set shop_id = excluded.shop_id;
  update shop_invites set code = new_invite_code(), expires_at = now() + interval '7 days' where shop_id = v_shop;
  return 'ok';
end;
$$;

create or replace function public.renew_invite() returns text
language sql security definer set search_path = public as $$
  update shop_invites set code = new_invite_code(), expires_at = now() + interval '7 days'
  where shop_id = my_shop_id() and is_shop_owner(shop_id)
  returning code
$$;

-- ---------- Row Level Security ----------
-- Herkes yalnızca bağlı olduğu dükkanı görür. Silme yalnızca dükkan sahibindedir.

alter table public.shops           enable row level security;
alter table public.shop_members    enable row level security;
alter table public.shop_invites    enable row level security;
alter table public.vehicles        enable row level security;
alter table public.service_records enable row level security;

drop policy if exists "shops_owner" on public.shops;
drop policy if exists "vehicles_own_shop" on public.vehicles;
drop policy if exists "service_records_own_shop" on public.service_records;

drop policy if exists "shops_select" on public.shops;
create policy "shops_select" on public.shops for select to authenticated
  using (owner_id = auth.uid() or id = public.my_shop_id());
drop policy if exists "shops_insert" on public.shops;
create policy "shops_insert" on public.shops for insert to authenticated
  with check (owner_id = auth.uid() and dpa_version is not null);
drop policy if exists "shops_update" on public.shops;
create policy "shops_update" on public.shops for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "members_select" on public.shop_members;
create policy "members_select" on public.shop_members for select to authenticated
  using (shop_id = public.my_shop_id());
drop policy if exists "members_remove" on public.shop_members;
create policy "members_remove" on public.shop_members for delete to authenticated
  using (role = 'cirak' and public.is_shop_owner(shop_id));

drop policy if exists "invites_owner" on public.shop_invites;
create policy "invites_owner" on public.shop_invites for select to authenticated
  using (shop_id = public.my_shop_id() and public.is_shop_owner(shop_id));

drop policy if exists "vehicles_select" on public.vehicles;
create policy "vehicles_select" on public.vehicles for select to authenticated
  using (shop_id = public.my_shop_id());
drop policy if exists "vehicles_insert" on public.vehicles;
create policy "vehicles_insert" on public.vehicles for insert to authenticated
  with check (shop_id = public.my_shop_id());
drop policy if exists "vehicles_update" on public.vehicles;
create policy "vehicles_update" on public.vehicles for update to authenticated
  using (shop_id = public.my_shop_id()) with check (shop_id = public.my_shop_id());
drop policy if exists "vehicles_delete" on public.vehicles;
create policy "vehicles_delete" on public.vehicles for delete to authenticated
  using (public.is_shop_owner(shop_id));

drop policy if exists "records_select" on public.service_records;
create policy "records_select" on public.service_records for select to authenticated
  using (shop_id = public.my_shop_id());
drop policy if exists "records_insert" on public.service_records;
create policy "records_insert" on public.service_records for insert to authenticated
  with check (shop_id = public.my_shop_id());
drop policy if exists "records_update" on public.service_records;
create policy "records_update" on public.service_records for update to authenticated
  using (shop_id = public.my_shop_id()) with check (shop_id = public.my_shop_id());
drop policy if exists "records_delete" on public.service_records;
create policy "records_delete" on public.service_records for delete to authenticated
  using (public.is_shop_owner(shop_id));

revoke all on public.shops, public.shop_members, public.shop_invites,
  public.vehicles, public.service_records from anon, authenticated;
grant select, insert, update on public.shops to authenticated;
grant select, delete on public.shop_members to authenticated;
grant select on public.shop_invites to authenticated;
grant select, insert, update, delete on public.vehicles, public.service_records to authenticated;

-- ---------- Kayıt ----------

drop function if exists public.save_service(text, text, text, text[], text, date);
drop function if exists public.save_service(text, text, text, text, text[], text, date);

-- Aracı (yoksa) oluşturup servis kaydını tek işlemde ekler.
-- security invoker: RLS politikaları burada da geçerlidir.
-- Aynı recordId ikinci kez gelirse (çevrimdışı tekrar deneme) hiçbir şey yapmaz.
create or replace function public.save_service(p jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_shop    uuid := my_shop_id();
  v_vehicle uuid;
  v_record  uuid := (p ->> 'recordId')::uuid;
begin
  if v_shop is null then raise exception 'Dükkan bulunamadı'; end if;
  if exists (select 1 from service_records where id = v_record) then return v_record; end if;

  insert into vehicles (shop_id, plate, customer_name, salutation, phone, brand, model, year)
  values (v_shop, p ->> 'plate', p ->> 'customerName', p ->> 'salutation', p ->> 'phone',
          p ->> 'brand', p ->> 'model', p ->> 'year')
  on conflict (shop_id, plate) do update set
    customer_name = excluded.customer_name, salutation = excluded.salutation, phone = excluded.phone,
    brand = excluded.brand, model = excluded.model, year = excluded.year
  returning id into v_vehicle;

  insert into service_records
    (id, shop_id, vehicle_id, services, note, service_date, next_service_date, km, price, paid, status, photos,
     parts, next_km)
  values (
    v_record, v_shop, v_vehicle,
    array(select jsonb_array_elements_text(p -> 'services')),
    p ->> 'note', (p ->> 'serviceDate')::timestamptz, (p ->> 'nextServiceDate')::date,
    (p ->> 'km')::integer, (p ->> 'price')::integer, (p ->> 'paid')::integer, p ->> 'status',
    array(select jsonb_array_elements_text(p -> 'photos')),
    coalesce(p ->> 'parts', ''), (p ->> 'nextKm')::integer
  );
  return v_record;
end;
$$;

revoke all on function public.save_service(jsonb), public.join_shop(text, text), public.renew_invite()
  from public, anon;
grant execute on function public.save_service(jsonb), public.join_shop(text, text), public.renew_invite()
  to authenticated;

-- ---------- Denetim kaydı ----------
-- Kim, hangi kaydı, ne zaman ekledi/değiştirdi/sildi. Kişisel veri içermez (yalnızca kimlikler).
-- Yalnızca dükkan sahibi okur; kimse istemciden yazamaz veya silemez.

create table if not exists public.audit_log (
  id          bigint generated always as identity primary key,
  shop_id     uuid not null,
  user_id     uuid,
  table_name  text not null,
  op          text not null,
  row_id      uuid,
  at          timestamptz not null default now()
);
create index if not exists audit_log_idx on public.audit_log (shop_id, at desc);
alter table public.audit_log enable row level security;
drop policy if exists "audit_owner" on public.audit_log;
create policy "audit_owner" on public.audit_log for select to authenticated
  using (public.is_shop_owner(shop_id));
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (shop_id, user_id, table_name, op, row_id)
  values (coalesce(new.shop_id, old.shop_id), auth.uid(), tg_table_name, tg_op, coalesce(new.id, old.id));
  return null;
end;
$$;
drop trigger if exists audit_vehicles on public.vehicles;
create trigger audit_vehicles after insert or update or delete on public.vehicles
  for each row execute function public.audit_row();
drop trigger if exists audit_records on public.service_records;
create trigger audit_records after insert or update or delete on public.service_records
  for each row execute function public.audit_row();

-- Denetim kayıtları 2 yıl tutulur (yalnızca dükkan sahibi için çalışır).
create or replace function public.purge_audit() returns void
language sql security definer set search_path = public as $$
  delete from audit_log
  where shop_id = my_shop_id() and is_shop_owner(shop_id) and at < now() - interval '2 years'
$$;
revoke all on function public.purge_audit() from public, anon;
grant execute on function public.purge_audit() to authenticated;

-- Saklama süresi dolan kayıtları siler; silinen kayıtların fotoğraf kimliklerini döner
-- (dosyaları istemci depodan kaldırır). Yalnızca dükkan sahibi için çalışır.
-- Kaydı kalmayan ve süresi dolan araçlar da silinir.
create or replace function public.purge_expired() returns text[]
language plpgsql security invoker set search_path = public as $$
declare
  v_shop   uuid := my_shop_id();
  v_cutoff timestamptz;
  v_photos text[];
begin
  if v_shop is null or not is_shop_owner(v_shop) then return '{}'; end if;
  select now() - make_interval(years => retention_years) into v_cutoff from shops where id = v_shop;

  with gone as (
    delete from service_records where shop_id = v_shop and service_date < v_cutoff returning photos
  )
  select coalesce(array_agg(p), '{}') into v_photos from gone cross join lateral unnest(gone.photos) as p;

  delete from vehicles v
    where v.shop_id = v_shop and v.created_at < v_cutoff
      and not exists (select 1 from service_records r where r.vehicle_id = v.id);
  perform purge_audit();
  return v_photos;
end;
$$;
revoke all on function public.purge_expired() from public, anon;
grant execute on function public.purge_expired() to authenticated;

-- ---------- Fotoğraflar ----------
-- Özel (public olmayan) depo; dosya yolu: <dükkan id>/<fotoğraf id>.jpg

insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "photos_select" on storage.objects;
create policy "photos_select" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_shop_id()::text);
drop policy if exists "photos_insert" on storage.objects;
create policy "photos_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_shop_id()::text);
drop policy if exists "photos_delete" on storage.objects;
create policy "photos_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = public.my_shop_id()::text
         and public.is_shop_owner(public.my_shop_id()));
