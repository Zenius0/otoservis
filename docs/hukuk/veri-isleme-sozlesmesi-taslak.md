# Veri İşleme Sözleşmesi — TASLAK

> **Bu bir taslaktır, hukuki görüş değildir.** İmzalatmadan önce mümkünse bir hukukçuya okutun. [...] alanlarını doldurun.
> Dayanak: 6698 sayılı KVKK m.3 (veri sorumlusu/veri işleyen), m.4, m.10, m.12 ve m.9.

> **Uygulamadaki kabul:** Dükkan sahibi hesap açarken (eski dükkanlar ilk girişte) metni onay kutusuyla kabul eder; sürüm (`lib/dpa.ts` → `DPA_VERSION`), zaman ve kabul eden hesap sunucuda `shops` tablosuna yazılır. Uygulamadaki metin bu taslağın kısaltılmış halidir; ikisini aynı tutun, metni değiştirirseniz sürümü artırın. Onay kutusunun imza yerine geçip geçmediği hukukçuya sorulacak maddelerdendir.

**Taraflar**
- **Veri Sorumlusu ("Dükkan"):** [Dükkan unvanı], [adres], [vergi no]
- **Veri İşleyen ("UstaTakip"):** [Unvan], [adres], [vergi no], [iletişim e-posta/telefon]

**1. Konu.** UstaTakip, Dükkan adına ve talimatları doğrultusunda araç servis kayıtlarını (müşteri adı, telefon, plaka, araç bilgisi, yapılan işlem, ücret/borç, fotoğraf) yazılım hizmeti olarak saklar ve işler.

**2. Amaç ve sınır.** Veriler yalnızca Dükkan'ın servis kaydı tutma, geçmiş takibi, ödeme takibi ve bakım hatırlatması amaçlarıyla işlenir. UstaTakip verileri kendi amaçları için kullanmaz, satmaz, üçüncü kişilerle paylaşmaz, pazarlama/analitik için kullanmaz.

**3. Barındırma ve aktarım.** Veriler Türkiye'de bulunan [sağlayıcı unvanı] sunucularında saklanır. UstaTakip, verileri Dükkan'ın yazılı onayı olmadan yurt dışına aktarmaz ve yurt dışından erişime açmaz. Alt işleyen: [barındırma sağlayıcısı] (güncel liste talep üzerine verilir; değişiklik önceden bildirilir).

**4. Güvenlik (KVKK m.12).** UstaTakip en az şu tedbirleri uygular: dükkanlar arası veri ayrımı (veritabanı düzeyinde erişim kuralları), şifreli bağlantı (HTTPS), güçlü kimlik doğrulama, yetkili/yetkisiz rol ayrımı, denetim kaydı, günlük yedek ve düzenli geri yükleme testi, sunucu güvenlik güncellemeleri.

**5. Gizlilik.** UstaTakip çalışanları verilere yalnızca teknik destek için ve gerektiği kadar erişir; gizlilik yükümlülüğü görev sona erdikten sonra da sürer (KVKK m.12/4).

**6. İlgili kişi talepleri.** Müşterilerin bilgi, düzeltme, silme vb. (m.11) talepleri Dükkan'a iletilir. Dükkan, kayıtları uygulama içinden düzeltebilir/silebilir ve "Kayıtlarımı İndir" ile kopya alabilir. UstaTakip talebe yardımcı olur.

**7. İhlal bildirimi.** UstaTakip, verilerin hukuka aykırı ele geçirildiğini öğrenirse **gecikmeksizin ve en geç [24] saat içinde** Dükkan'a bildirir. Dükkan, KVKK m.12/5 uyarınca ilgili kişilere ve Kurul'a bildirimden sorumludur; UstaTakip gerekli bilgileri sağlar.

**8. Saklama ve imha.** Servis kayıtları son işlem tarihinden itibaren [10] yıl saklanır, sonra otomatik silinir. Dükkan daha erken silebilir. Sözleşme sona erince UstaTakip, Dükkan'ın talebine göre verileri [30] gün içinde iade eder (dışa aktarım dosyası) ve ardından siler; yedeklerdeki kopyalar [14] gün içinde silinir.

**9. Denetim.** Dükkan, makul bir bildirimle UstaTakip'ten bu sözleşmeye uyumu gösteren bilgi isteyebilir.

**10. Sorumluluk.** KVKK m.12/2 uyarınca güvenlik tedbirlerinden Veri Sorumlusu ve Veri İşleyen birlikte sorumludur; taraflar birbirine karşı kusurları oranında sorumludur. [Üst sınır varsa yazın.]

**11. Süre ve fesih.** Hizmet sözleşmesi süresince geçerlidir. [Fesih koşulları.] Yetkili mahkeme: [şehir].

İmzalar: Veri Sorumlusu ........ / Veri İşleyen ........  Tarih: ........
