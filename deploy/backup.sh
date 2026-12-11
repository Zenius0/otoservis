#!/bin/sh
# Günlük yedek: veritabanı (hesaplar dahil) + fotoğraf dosyaları. İsteğe bağlı şifreleme ve ikinci sunucuya kopya.
# Kullanım (cron): 17 3 * * * SUPABASE_DIR=/opt/ustatakip/supabase-project BACKUP_PASSPHRASE=... /opt/ustatakip/backup.sh
#   BACKUP_DIR   yedeklerin yazılacağı klasör (varsayılan /var/backups/ustatakip)
#   KEEP_DAYS    kaç gün saklansın (varsayılan 14)
#   REMOTE       ikinci Türkiye sunucusu, örn. yedek@10.0.0.5:/yedekler/ustatakip (rsync ile; SSH anahtarı gerekir)
#   BACKUP_PASSPHRASE  doluysa dosyalar AES-256 ile şifrelenir (uzak kopya için önerilir)
set -eu
SUPABASE_DIR="${SUPABASE_DIR:-/opt/ustatakip/supabase-project}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/ustatakip}"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y-%m-%d_%H%M)"
umask 077
mkdir -p "$BACKUP_DIR"

finish() { # dosya
  if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
    openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_PASSPHRASE -in "$1" -out "$1.enc"
    rm -f "$1"; echo "$1.enc"
  else
    echo "$1"
  fi
}

DB_FILE="$BACKUP_DIR/db_$STAMP.dump"
docker exec supabase-db pg_dump -U supabase_admin -d postgres --format=custom --no-owner > "$DB_FILE"
[ -s "$DB_FILE" ] || { echo "HATA: veritabanı yedeği boş"; exit 1; }
DB_OUT="$(finish "$DB_FILE")"

ST_FILE="$BACKUP_DIR/storage_$STAMP.tar.gz"
tar -czf "$ST_FILE" -C "$SUPABASE_DIR/volumes" storage
ST_OUT="$(finish "$ST_FILE")"

find "$BACKUP_DIR" -type f \( -name 'db_*' -o -name 'storage_*' \) -mtime +"$KEEP_DAYS" -delete

if [ -n "${REMOTE:-}" ]; then
  rsync -a --chmod=F600 "$DB_OUT" "$ST_OUT" "$REMOTE/"
fi
echo "Yedek alındı: $DB_OUT $ST_OUT"
