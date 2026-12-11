#!/bin/sh
# Bir dükkanı ve tüm verisini kalıcı siler (sözleşme feshi / silme talebi).
# Kayıtlar, araçlar, fotoğraf dosyaları, davet kodu, denetim kaydı ve yalnızca bu dükkana bağlı hesaplar silinir.
# ÖNCE yedek alın ve gerekirse dükkana "Kayıtlarımı İndir" ile kopyasını verin. Geri alınamaz.
# Kullanım: sh delete-shop.sh DUKKAN_ID     (kimliği görmek için: sh delete-shop.sh liste)
set -eu
PSQL="docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -At"
ID="${1:?dükkan kimliği veya 'liste'}"

if [ "$ID" = "liste" ]; then
  $PSQL -c "select s.id, s.name, (select count(*) from vehicles v where v.shop_id = s.id) as arac, s.created_at::date from shops s order by s.created_at" </dev/null
  exit 0
fi
case "$ID" in *[!0-9a-f-]*|"") echo "HATA: geçersiz kimlik"; exit 1;; esac

NAME=$($PSQL -c "select name from shops where id = '$ID'" </dev/null)
[ -n "$NAME" ] || { echo "HATA: böyle bir dükkan yok"; exit 1; }
echo "Silinecek: $NAME ($ID)"
$PSQL -c "select 'araç: ' || count(*) from vehicles where shop_id = '$ID'" -c "select 'servis kaydı: ' || count(*) from service_records where shop_id = '$ID'" -c "select 'üye hesap: ' || count(*) from shop_members where shop_id = '$ID'" </dev/null
printf "Onaylamak için dükkan adını aynen yazın: "
read -r CONFIRM
[ "$CONFIRM" = "$NAME" ] || { echo "Vazgeçildi."; exit 1; }

# 1) Fotoğraf dosyaları (depo konteynerinde bu dükkanın klasörü)
docker exec supabase-storage sh -c "find /var/lib/storage -type d -name '$ID' -path '*photos*' -prune -exec rm -rf {} +"

# 2) Veritabanı: dükkan (kayıtlar ve üyelikler zincirleme silinir), depo kayıtları, denetim, yalnızca bu dükkana bağlı hesaplar
$PSQL <<SQL
begin;
-- Supabase depo tablosundan doğrudan silmeyi bu işlem için açar (dosyalar yukarıda silindi).
set local storage.allow_delete_query = 'true';
create temp table gone_users on commit drop as
  select m.user_id from shop_members m where m.shop_id = '$ID'
  and not exists (select 1 from shop_members o where o.user_id = m.user_id and o.shop_id <> '$ID');
delete from storage.objects where bucket_id = 'photos' and name like '$ID/%';
delete from audit_log where shop_id = '$ID';
delete from shops where id = '$ID';
delete from auth.users where id in (select user_id from gone_users);
commit;
SQL
echo "Silindi: $NAME. Yedeklerdeki kopya, yedek saklama süresi (14 gün) dolunca kendiliğinden gider."
