# KVKK ve mesaj mevzuatı notu (güncelleme: 11 Aralık 2026)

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
| Yurt dışına aktarım (m.9, 7499 ile değişik) | Yeterlilik kararı veya uygun güvence (ör. Kurulun standart sözleşmesi) gerekir; standart sözleşme 5 iş günü içinde Kuruma bildirilir. Rehberle teyit edildi (aşağıya bakın). | ✅ |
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

## Yurt dışı aktarım: kanun ve rehber bulguları (okundu)
Kaynak: 6698 m.9 (7499 ile değişik) ve KVKK [Yurt Dışına Aktarım Rehberi](https://www.kvkk.gov.tr/Icerik/8143/Kisisel-Verilerin-Yurt-Disina-Aktarilmasi-Rehberi) (Ocak 2025). Rehberin ilgili bölümleri okundu; Yönetmelik ve standart sözleşme metinlerinin kendisi okunmadı.
- **Yurt dışındaki bulutta saklama aktarımdır**; yurt dışından uzaktan erişim (destek amaçlı bile) de öyle (rehber s.16).
- Üç kademe: yeterlilik kararı (rehber tarihinde, Ocak 2025, belirlenmiş ülke yoktu; güncel durumu Kurum sitesinden kontrol edin) → uygun güvence (standart sözleşme, BŞK, izinli taahhütname) → arızi aktarım.
- **Arızi aktarım/açık rıza sürekli barındırmaya uymaz**: düzenli ve sürekli aktarım ile veri tabanına doğrudan erişim istisnai sayılmaz (rehber s.66).
- Standart sözleşme: 4 tip (SS-1..4), seçimlik maddeler dışında **değiştirilemez**, iki tarafça imzalanır, imzadan sonra **5 iş günü içinde** Kurum'a bildirilir (KEP/fiziki/bildirim modülü); bildirmemenin cezası m.18/1-d (taban 50.000–1.000.000 TL, yıllık yeniden değerlenir).
- Madde 12/2: veri işleyen kullanılsa bile **veri sorumlusu (dükkan) güvenlik tedbirlerinden müştereken sorumludur.**

**Karar:** Veri ve yedekler **Türkiye'de** tutulur, yurt dışından erişim verilmez → aktarım doğmaz. Kurulum: [SELF_HOST.md](SELF_HOST.md).
Yurt dışı servis eklenecekse (hata izleme, e-posta, analitik, CDN/vekil, yurt dışı yedek) önce bu belgeye göre değerlendirin:
müşteri verisi veya IP/kullanıcı kimliği taşıyorsa aktarım sayılabilir.

## Uygulamada yapılanlar
- Aydınlatma metni taslağı (`lib/kvkk.ts`) ve `/kvkk` ekranı
- Hatırlatma mesajında kampanya yok; "istemezseniz yazın" satırı var; araç bazında "hatırlatma istemiyor" anahtarı
- Düzeltme ve silme, dükkan sahibi için "Kayıtlarımı İndir" (müşteri erişim/taşınabilirlik talepleri için)
- Dükkanlar arası erişim ayrımı (RLS) ve **otomatik testleri** (`npm run test:db`), fotoğraflar özel depoda, depolama kuralları dükkana bağlı
- Davet kodu: 16 karakter, 7 gün, tek kullanımlık, yanlış denemeye sınır
- Saklama süresi: varsayılan 10 yıl, dolunca otomatik silme (`shops.retention_years`)
- Denetim kaydı (`audit_log`, kişisel veri içermez, 2 yıl)
- Taslak belgeler: [veri işleme sözleşmesi](hukuk/veri-isleme-sozlesmesi-taslak.md), [saklama ve imha](hukuk/saklama-imha-politikasi-taslak.md), [ihlal prosedürü](hukuk/ihlal-proseduru.md)

## Sizin yapmanız gerekenler
1. Sunucuyu Türkiye'de kurun ve sağlayıcıdan yazılı cevapları alın ([SELF_HOST.md](SELF_HOST.md) bölüm 1).
2. Aydınlatma metnindeki [boşlukları](../lib/kvkk.ts) doldurun ve müşteriye ulaştırın (dükkanda asılı yazı veya QR, ya da WhatsApp ile).
3. Her dükkanla [veri işleme sözleşmesini](hukuk/veri-isleme-sozlesmesi-taslak.md) imzalayın.
4. Saklama süresini ve ihlal prosedürünü teyit edin.
5. VERBİS (veri sorumluları sicili) yükümlülüğü size/dükkana düşüyor mu, kontrol edin (kaynaklar eşik konusunda çelişiyor).
6. Mesaj metnine dükkanın telefonunu eklemeyi düşünün (m.7/2).

## Avukat bulamıyor/yetiremiyorsanız
Yukarıdaki en ağır yük (yurt dışı aktarım) Türkiye'de barındırmayla ortadan kalkar. Kalanlar çoğunlukla belge işi ve taslakları hazır.
Hukukçuya yalnızca şu **dört kısa soruyu** sorsanız yeter; çoğu tek saatlik bir görüşmedir:
1. Bakım hatırlatma ve "aracınız hazır" WhatsApp mesajları 6563 m.6/1 kapsamında onaysız gönderilebilir mi?
2. Bu belge setinde (aydınlatma, işleme sözleşmesi, saklama süresi) eksik/yanlış var mı?
3. VERBİS: bizim ve dükkanların kaydı gerekiyor mu?
4. Dükkan–UstaTakip–barındırma sağlayıcısı zincirinde roller doğru mu?

Ücretli avukat bulmak zorsa: bulunduğunuz ildeki baronun/belediyenin ücretsiz veya düşük ücretli hukuki danışma hizmeti olup olmadığını sorun
(bu hizmetin varlığını ve kapsamını doğrulamadım, ilinize göre değişir); online hukuki danışmanlık platformlarından tek seferlik kısa görüş alınabilir.
Kurum'a (kvkk.gov.tr) genel sorular yöneltebilirsiniz; bağlayıcı hukuki görüş vermez.

## Kaynaklar
- [6698 sayılı Kanun](https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6698.doc)
- [6563 sayılı Kanun](https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6563.doc)
- İkincil: [onaysız ileti halleri](https://verabilisim.com/ticari-elektronik-ileti-izni), [VERBİS istisnaları](https://www.mondaq.com/turkey/data-protection/1736820/2026-verb%C4%B0s-kay%C4%B1t-%C4%B0stisnalar%C4%B1-100-milyon-tl-e%C5%9Fi%C4%9Fi-ve-g%C3%BCncel-kurallar), [2026 cezaları](https://www.mondaq.com/turkey/data-protection/1726256/2026-y%C4%B1l%C4%B1-kvkk-%C4%B0dari-para-cezalar%C4%B1-g%C3%BCncel-tutarlar-ve-uyar%C4%B1lar)
