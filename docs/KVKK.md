# KVKK ve mesaj mevzuatı notu (5 Aralık 2026)

Bu belge hukuki görüş değildir. Yayına almadan önce bir hukukçuya kontrol ettirin.
Güven düzeyi: ✅ kanun metninden okundu · ⚠️ ikincil kaynak veya genel bilgi, doğrulanmalı.

## Roller
- ⚠️ Müşteri verisinde **dükkan veri sorumlusu**, UstaTakip'i işleten **veri işleyendir**. Aralarında yazılı bir veri işleme sözleşmesi olmalıdır.
- ⚠️ UstaTakip, ustaların hesap bilgileri için ayrıca veri sorumlusudur.
- Ad, telefon, plaka, işlem ve borç bilgisi kişisel veridir.

## 6698 sayılı KVKK
| Konu | Özet | Güven |
|---|---|---|
| İşleme dayanağı (m.5/2) | Servis kaydı için sözleşmenin ifası (c), meşru menfaat (f). Bunlar için açık rıza şart değildir. | ✅ |
| Aydınlatma (m.10) | Kimlik, amaç, aktarım, toplama yöntemi, hukuki sebep ve haklar bildirilir. | ✅ |
| İlgili kişi hakları (m.11, m.13) | Öğrenme, düzeltme, silme vb. Başvuru en geç 30 günde sonuçlandırılır. | ✅ |
| Güvenlik ve ihlal (m.12) | İhlal en kısa sürede ilgilisine ve Kurula bildirilir. | ✅ |
| 72 saat | Kurulun 2019/10 sayılı kararındaki süre. | ⚠️ |
| Yurt dışına aktarım (m.9, 7499 ile değişik) | Yeterlilik kararı veya uygun güvence (ör. Kurulun standart sözleşmesi) gerekir; standart sözleşme 5 iş günü içinde Kuruma bildirilir. | ✅ |
| VERBİS | Küçük işletmeler çoğunlukla muaf (sık anılan eşik: 50'den az çalışan ve 100 milyon TL'den az bilanço). Kaynaklar "ve/veya" konusunda çelişiyor. Muafiyet diğer yükümlülükleri kaldırmaz. | ⚠️ |
| Cezalar (2026) | Aydınlatma ihlali yaklaşık 85 bin – 1,7 milyon TL; veri güvenliği yaklaşık 256 bin – 17 milyon TL. | ⚠️ |

## Mesajlar (6563 sayılı Kanun)
| Konu | Özet | Güven |
|---|---|---|
| Bakım hatırlatması (m.6/1) | Müşteri iletişim bilgisini kendisi verdiyse, aldığı mal veya hizmetin kullanım ve bakımına yönelik ileti için ayrıca onay aranmaz. | ✅ |
| Kampanya, indirim, tanıtım | Bu istisnaya girdiği yazmıyor. Önceden onay ve İYS kaydı gerekir diye davranın. | ⚠️ |
| Reddetme hakkı (m.8) | Alıcı gerekçesiz reddedebilir; ret kolay ve ücretsiz olmalı, iletide bilgisi verilmeli, gönderim durmalıdır. | ✅ |
| Gönderen bilgisi (m.7/2) | İletide hizmet sağlayıcı ve iletişim bilgisi bulunmalıdır. | ✅ |
| Borç hatırlatma | Yönetmelikte onaysız gönderilebilen bildirimler arasında sayıldığı aktarılıyor; yönetmelik metni okunamadı. | ⚠️ |
| WhatsApp | Kanun adını anmıyor; araç listesi açık uçlu olduğu için kapsamda sayın. | ⚠️ |

## Uygulamada yapılanlar
- Aydınlatma metni taslağı (`lib/kvkk.ts`), `/kvkk` ekranı ve araç kartından WhatsApp ile gönderme
- Hatırlatma mesajında kampanya yok; "istemezseniz yazın" satırı var
- Araç bazında "hatırlatma istemiyor" anahtarı
- Düzeltme ve silme (müşteri talepleri için), dükkanlar arası erişim ayrımı (RLS), fotoğraflar özel depoda

## Sizin yapmanız gerekenler
1. Aydınlatma metnindeki boşlukları doldurup hukukçuya onaylatın; dükkana asın.
2. **Yurt dışı aktarım:** Supabase ve yayın sunucusu yurt dışındadır (AB bölgesi de yurt dışıdır). Standart sözleşmenin sağlayıcıyla imzalanıp imzalanamayacağını veya başka bir yolu hukukçuyla çözün. Gerçek müşteri verisinden önce en kritik konu budur.
3. Dükkanlarla veri işleme sözleşmesi hazırlayın.
4. Saklama süresi belirleyin; süresi dolan kayıtları silin.
5. İhlal durumunda kimin ne yapacağını yazın.
6. Mesaj metnine dükkanın telefonunu eklemeyi hukukçuya sorun (m.7/2).

## Kaynaklar
- [6698 sayılı Kanun](https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6698.doc)
- [6563 sayılı Kanun](https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6563.doc)
- İkincil: [onaysız ileti halleri](https://verabilisim.com/ticari-elektronik-ileti-izni), [VERBİS istisnaları](https://www.mondaq.com/turkey/data-protection/1736820/2026-verb%C4%B0s-kay%C4%B1t-%C4%B0stisnalar%C4%B1-100-milyon-tl-e%C5%9Fi%C4%9Fi-ve-g%C3%BCncel-kurallar), [2026 cezaları](https://www.mondaq.com/turkey/data-protection/1726256/2026-y%C4%B1l%C4%B1-kvkk-%C4%B0dari-para-cezalar%C4%B1-g%C3%BCncel-tutarlar-ve-uyar%C4%B1lar)
