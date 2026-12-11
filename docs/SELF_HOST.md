# Türkiye'de kendi sunucuda kurulum (Docker)

Amaç: tüm müşteri verisi, hesaplar ve fotoğraflar **Türkiye'deki bir sunucuda** kalsın; yurt dışına aktarım doğmasın
(bkz. [KVKK.md](KVKK.md)). Yazılım Supabase (resmî Docker kurulumu) + UstaTakip uygulamasıdır; ikisi aynı sunucuda
çalışır ve tek alan adıyla sunulur.

> **Durum (12 Aralık 2026):** Bu adımların tamamı yerel bir Docker ortamında (Mac) denendi: uygulama imajı derlendi,
> resmî Supabase yığını + Caddy + UstaTakip birlikte kalktı (hepsi "healthy"), şema iki kez yüklendi, 22 uçtan uca
> kontrol (hesap açma, kayıt, fotoğraf, çırak daveti, başka dükkanın görememesi, anonim erişimin kapalı olması) geçti,
> yedek, şifreli yedekten geri yükleme ve şifre sıfırlama çalıştı. **Denenmeyenler:** gerçek alan adı ve Let's Encrypt
> sertifikası (yerelde Caddy kendi sertifikasını kullandı), gerçek bir Türk sağlayıcı sunucusu, telefonda kurulum,
> tarayıcıda arayüz (yerel sertifika güvenilir olmadığı için). Bunlar ilk kurulumda sınanmalı (en alttaki liste).
>
> **Dosya sistemi:** Fotoğraf deposu, dosya sisteminin genişletilmiş özniteliklerini (xattr) kullanır. Linux'ta ext4/xfs
> sorunsuzdur; ağ diskleri (NFS vb.) veya macOS paylaşımlı klasörler çalışmaz.

## 0. Gerekenler
- **Sunucu:** Türk bir firmanın, **Türkiye'deki veri merkezindeki** Ubuntu 24.04 sunucusu. Resmî dokümana göre
  Supabase için en az 4 GB RAM önerilir; rakamı kiralamadan önce [resmî kılavuzdan](https://supabase.com/docs/guides/self-hosting/docker) doğrulayın.
- **Alan adı** (ör. `defter.ornek.com.tr`): DNS'te A kaydı sunucunun IP'sine. **Cloudflare gibi "vekil" (proxy) açmayın**;
  trafik (müşteri verisi dahil) yurt dışındaki vekil sunucudan geçer. Yalnızca DNS kullanın.
- Kendi bilgisayarınızda SSH anahtarı (`ssh-keygen -t ed25519`).

## 1. Sağlayıcıya sorulacaklar (yazılı cevap alın)
1. Veri merkezi Türkiye'de mi? Şirket Türk mü?
2. Destek ekibi veya ana şirket sunucuya **yurt dışından** erişebiliyor mu? (Rehbere göre yurt dışından uzaktan erişim de aktarım sayılır.)
3. Alt yüklenici veya yedek konumu yurt dışında mı?
4. Veri işleme/gizlilik şartları sözleşmede var mı?

## 2. Sunucuyu sertleştirme
Sunucuya SSH anahtarınızla girin, sonra:
```bash
git clone https://github.com/Zenius0/otoservis.git /opt/ustatakip/ustatakip
sudo sh /opt/ustatakip/ustatakip/deploy/harden.sh
```
Güvenlik duvarı (yalnızca SSH, 80, 443), otomatik güvenlik güncellemesi, deneme saldırısı engeli kurulur; anahtar varsa
parola ile SSH girişi kapanır. Çıktıda dışarıya dinleyen başka port görürseniz durun ve nedenini bulun.

## 3. Supabase kurulumu (resmî betik)
```bash
cd /opt/ustatakip
curl -fsSL https://raw.githubusercontent.com/supabase/supabase/master/docker/setup.sh -o supabase-setup.sh
sh supabase-setup.sh --project-dir supabase-project
```
Betik Docker'ı kurar, resmî dosyaları `supabase-project/` içine alır ve **rastgele parolaları/anahtarları** üretir.

## 4. UstaTakip ayarları
```bash
cd /opt/ustatakip
sh ustatakip/deploy/apply-settings.sh supabase-project defter.ornek.com.tr
cp ustatakip/deploy/Caddyfile            supabase-project/volumes/proxy/caddy/Caddyfile
cp ustatakip/deploy/docker-compose.app.yml supabase-project/docker-compose.app.yml
cd supabase-project
sh run.sh config add caddy
sh run.sh config add app
sh run.sh start
```
İlk başlatma imajları indirir ve uygulamayı derler; birkaç dakika sürer. `sh run.sh status` hepsi "healthy" olmalı.

## 5. Veritabanı şemasını yükleme
```bash
docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < /opt/ustatakip/ustatakip/supabase/schema.sql
```
Güncellemelerden sonra aynı komutu tekrar çalıştırmak güvenlidir (veri korunur).

## 6. İlk deneme
`https://defter.ornek.com.tr` adresini açın → "Hesabım yok" → hesap açın (e-posta doğrulaması yoktur) → dükkan adı → kayıt ekleyin.
Çırak hesabı, fotoğraf yükleme ve çıkış/giriş de deneyin.

## 7. Yönetim paneli (Studio)
İnternete **kapalıdır**. Gerektiğinde kendi bilgisayarınızdan:
```bash
ssh -L 3001:127.0.0.1:3001 kullanici@sunucu
```
sonra tarayıcıda `http://localhost:3001`. Parolalar için sunucuda: `cd /opt/ustatakip/supabase-project && sh run.sh secrets`.

## 8. Yedek (zorunlu)
```bash
sudo cp /opt/ustatakip/ustatakip/deploy/{backup.sh,restore-test.sh,reset-password.sh,delete-shop.sh} /opt/ustatakip/ && sudo chmod +x /opt/ustatakip/*.sh
sudo crontab -e
# her gece 03:17 (BACKUP_PASSPHRASE'i bir parola yöneticisinde de saklayın; kaybederseniz yedek açılmaz)
17 3 * * * SUPABASE_DIR=/opt/ustatakip/supabase-project BACKUP_PASSPHRASE='...' REMOTE='yedek@ikinci-sunucu:/yedekler/ustatakip' /opt/ustatakip/backup.sh >> /var/log/ustatakip-backup.log 2>&1
```
- `REMOTE` **başka bir Türkiye sunucusu** olmalı. Yurt dışı depolama (S3, Backblaze vb.) yeni bir aktarım doğurur.
- Yedek dosyaları tam bir felaket kurtarma için yeterlidir: hesaplar (şifreleriyle), dükkanlar, kayıtlar ve fotoğraf dosyaları. Yeni sunucuda Supabase kurup `pg_restore -U supabase_admin --no-owner --clean --if-exists` ile yükleyin ve fotoğraf arşivini `volumes/storage` içine açın.
- **Ayda bir** `sudo BACKUP_PASSPHRASE='...' /opt/ustatakip/restore-test.sh` çalıştırın: geçici bir veritabanına yükleyip kayıt sayılarını gösterir. Sayılar doğru değilse yedeğiniz yok demektir.

## 9. Şifre unutulursa
E-posta altyapısı olmadığı için yönetici sıfırlar:
```bash
sudo /opt/ustatakip/reset-password.sh usta@ornek.com 'GeciciSifre123'
```

## 9b. Dükkanı silme (fesih / silme talebi)
```bash
sudo /opt/ustatakip/delete-shop.sh liste            # kimlikleri gösterir
sudo /opt/ustatakip/delete-shop.sh <dükkan-kimliği> # dükkan adını yazarak onaylanır
```
Kayıtlar, fotoğraflar, denetim kaydı ve yalnızca bu dükkana bağlı hesaplar silinir. Önce yedek alın; geri alınamaz.

## 10. Güncelleme
```bash
cd /opt/ustatakip/ustatakip && git pull
docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/schema.sql
cd ../supabase-project && docker compose build app && sh run.sh recreate app
```
Supabase'in kendisini güncellemeden önce **yedek alın**, sonra resmî `sh update.sh` kılavuzunu izleyin.

## Kontrol listesi (ilk kurulumdan sonra)
- [ ] `https://alan-adi` açılıyor, kilit simgesi geçerli
- [ ] Hesap açma, giriş, kayıt ekleme, araç arama çalışıyor
- [ ] Fotoğraf yükleme ve görüntüleme çalışıyor; başka dükkanın hesabıyla görünmüyor
- [ ] Çırak daveti çalışıyor; çırak silemiyor
- [ ] Telefonda "Ana ekrana ekle" ve internetsiz açılış çalışıyor
- [ ] `ss -tlnH` çıktısında dışarıya yalnızca SSH, 80, 443 var
- [ ] `https://alan-adi:3001`, `:8000`, `:5432` **açılmıyor**
- [ ] İlk yedek alındı ve `restore-test.sh` doğru sayıları gösterdi
- [ ] Sağlayıcıdan 1. bölümdeki yazılı cevaplar alındı
