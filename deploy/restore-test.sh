#!/bin/sh
# Son veritabanı yedeğini geçici bir veritabanına yükleyip kayıt sayılarını gösterir.
# Canlı sisteme dokunmaz. Ayda bir çalıştırın; yedeğiniz denenmediyse yedeğiniz yoktur.
# Şifreli yedek için BACKUP_PASSPHRASE verin.
set -eu
BACKUP_DIR="${BACKUP_DIR:-/var/backups/ustatakip}"
LATEST="$(ls -1t "$BACKUP_DIR"/db_* 2>/dev/null | head -1 || true)"
[ -n "$LATEST" ] || { echo "HATA: yedek bulunamadı"; exit 1; }
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"; docker rm -f ustatakip-restore-test >/dev/null 2>&1 || true' EXIT
case "$LATEST" in
  *.enc) openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in "$LATEST" -out "$WORK/db.dump" ;;
  *) cp "$LATEST" "$WORK/db.dump" ;;
esac
IMAGE="$(docker inspect --format '{{.Config.Image}}' supabase-db)"
echo "Yedek: $LATEST  (imaj: $IMAGE)"
docker run -d --name ustatakip-restore-test -e POSTGRES_PASSWORD=test "$IMAGE" >/dev/null
i=0; until docker exec ustatakip-restore-test pg_isready -U postgres -h localhost >/dev/null 2>&1; do
  i=$((i+1)); [ $i -lt 60 ] || { echo "HATA: geçici veritabanı açılmadı"; exit 1; }; sleep 2
done
sleep 3
docker cp "$WORK/db.dump" ustatakip-restore-test:/tmp/db.dump
# Hesap tablolarını (auth) geri yüklemek için süper kullanıcı (supabase_admin) gerekir.
# Bazı Supabase'e özgü nesneler uyarı verebilir; kayıt sayıları asıl ölçüt.
docker exec ustatakip-restore-test pg_restore -U supabase_admin -h localhost -d postgres --no-owner --clean --if-exists /tmp/db.dump >/dev/null 2>&1 || true
docker exec ustatakip-restore-test psql -U supabase_admin -h localhost -d postgres -At -c \
  "select 'dükkan: '||count(*) from public.shops union all select 'araç: '||count(*) from public.vehicles union all select 'servis kaydı: '||count(*) from public.service_records union all select 'hesap: '||count(*) from auth.users"
echo "Geri yükleme testi tamam."
