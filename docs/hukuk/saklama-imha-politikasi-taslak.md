# Saklama ve İmha Politikası — TASLAK

> **Taslaktır, hukuki görüş değildir.** Süreleri mevzuata göre hukukçu/mali müşavirle teyit edin.

| Veri | Amaç | Süre | Nasıl silinir |
|---|---|---|---|
| Müşteri adı, telefon, plaka, araç bilgisi | Servis ilişkisi ve geçmiş takibi | Son işlemden itibaren [10 yıl] | Süre dolunca otomatik (dükkan sahibi uygulamayı açınca); istenirse araç sayfasından elle |
| Servis kaydı (işlem, parça, km, ücret, borç) | Garanti/anlaşmazlık kanıtı, mali kayıt | Son işlemden itibaren [10 yıl] | Aynı |
| Fotoğraflar | İşlem kanıtı | Bağlı olduğu kaydın süresi | Kayıtla birlikte silinir |
| Denetim kaydı | Güvenlik ve ihlal incelemesi | 2 yıl | Otomatik |
| Yedekler | Felaket kurtarma | 14 gün | Otomatik (`backup.sh`) |
| Hesap bilgileri (e-posta) | Giriş | Hesap açık olduğu sürece | Hesap kapatılınca |

**Silme talebi:** Müşteri silinmesini isterse usta aracı sayfasından siler (fotoğraflar dahil). Yasal saklama yükümlülüğü varsa (ör. mali kayıt) talep, mevzuattaki süre bitene kadar reddedilebilir ve müşteriye gerekçesi bildirilir.

**Süre değişikliği:** `shops.retention_years` değeri (1–30 yıl) veritabanında tek yerden değiştirilir.
