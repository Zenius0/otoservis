# UstaTakip

Oto tamir servisleri için mobil öncelikli (PWA) dijital servis defteri: kayıt, araç geçmişi, bakım hatırlatma, veresiye.

## Çalıştırma

```bash
npm install
npm run dev
```

Yayın sürümü (çevrimdışı destek yalnızca bunda çalışır):

```bash
npm run build
npm start
```

`.env.local` içinde Supabase bilgileri boşsa uygulama **Demo Modu** ile (tarayıcıda) çalışır.
Dosyada bilgiler doluyken demo modunu denemek için:

```bash
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npm run dev
```

## Türkiye'de kendi sunucu (önerilen)

Müşteri verisi yurt dışına çıkmasın diye Supabase'i kendi Türkiye sunucunuzda Docker ile çalıştırın: [docs/SELF_HOST.md](docs/SELF_HOST.md).
Güvenlik testleri: `npm run test:db`.

## Supabase (bulut / geliştirme)

1. SQL Editor'de `supabase/schema.sql` dosyasının tamamını çalıştırın (güncellemelerden sonra tekrar).
2. `.env.example` dosyasını `.env.local` olarak kopyalayıp Project URL ve publishable (anon) anahtarı girin. `service_role` / secret anahtarı kullanmayın.
3. Authentication → URL Configuration: Site URL ve Redirect URLs alanlarına uygulamanın adresini ekleyin (onay ve şifre yenileme bağlantıları için).
4. Sunucuyu yeniden başlatın.

Demo Modu'ndaki veriler Supabase'e taşınmaz.

## Çevrimdışı

Yayın sürümü bir kez internetle açıldıktan sonra internetsiz de açılır. Yeni kayıtlar telefonda bekler,
uygulama açıkken bağlantı gelince gönderilir. Düzeltme, silme ve ödeme alma internet ister.

## Telefona yükleme

HTTPS üzerinden yayınlayın. Android Chrome: menü → "Ana ekrana ekle". iPhone Safari: Paylaş → "Ana Ekrana Ekle".

## KVKK

`docs/KVKK.md` dosyasını yayına almadan önce okuyun.
