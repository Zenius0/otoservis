#!/bin/sh
# Supabase proje klasöründeki .env dosyasını UstaTakip için ayarlar.
# Kullanım: sh apply-settings.sh /opt/ustatakip/supabase-project ornek.com.tr
set -eu
DIR="${1:?proje klasörü}"; DOMAIN="${2:?alan adı (örn. defter.ornek.com.tr)}"
ENV="$DIR/.env"
[ -f "$ENV" ] || { echo "HATA: $ENV yok"; exit 1; }

set_var() { # anahtar değer
  if grep -q "^$1=" "$ENV"; then
    # sed ayracı olarak | kullanılır; değerlerde | bulunmaz
    sed -i.bak "s|^$1=.*|$1=$2|" "$ENV"
  else
    echo "$1=$2" >> "$ENV"
  fi
}

set_var PROXY_DOMAIN "$DOMAIN"
set_var SUPABASE_PUBLIC_URL "https://$DOMAIN"
set_var API_EXTERNAL_URL "https://$DOMAIN/auth/v1"
set_var SITE_URL "https://$DOMAIN"
# E-posta altyapısı yok: hesaplar e-posta doğrulaması olmadan açılır.
set_var ENABLE_EMAIL_AUTOCONFIRM true
set_var ENABLE_ANONYMOUS_USERS false
# Fotoğraf boyutu üst sınırı (bayt): 5 MB
set_var FILE_SIZE_LIMIT 5242880
rm -f "$ENV.bak"
chmod 600 "$ENV"
echo "Tamam: $ENV güncellendi (alan adı: $DOMAIN). .env dosyasını kimseyle paylaşmayın, depoya koymayın."
