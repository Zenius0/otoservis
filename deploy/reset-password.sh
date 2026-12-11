#!/bin/sh
# E-posta altyapısı olmadığı için unutulan şifreyi yönetici sıfırlar.
# Kullanım: sh reset-password.sh usta@ornek.com 'YeniSifre123'
# Şifreyi ustaya güvenli bir yoldan iletin ve ilk girişte değiştirmesini söyleyin.
set -eu
EMAIL="${1:?e-posta}"; NEWPW="${2:?yeni şifre (en az 8 karakter)}"
[ "${#NEWPW}" -ge 8 ] || { echo "HATA: şifre en az 8 karakter olmalı"; exit 1; }
docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -v email="$EMAIL" -v pw="$NEWPW" <<'SQL'
update auth.users set encrypted_password = extensions.crypt(:'pw', extensions.gen_salt('bf')), updated_at = now()
where lower(email) = lower(:'email');
select case when count(*) = 1 then 'Şifre güncellendi' else 'HATA: bu e-posta bulunamadı' end from auth.users where lower(email) = lower(:'email');
SQL
