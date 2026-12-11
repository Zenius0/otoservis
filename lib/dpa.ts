/**
 * Veri İşleme Sözleşmesi (taslak). Metin docs/hukuk/veri-isleme-sozlesmesi-taslak.md ile aynı tutulur.
 * Yayına almadan önce [köşeli] alanları doldurun ve bir hukukçuya okutun; metin değişirse DPA_VERSION'ı artırın
 * (dükkan sahipleri yeni sürümü bir sonraki girişte yeniden kabul eder).
 */
export const DPA_VERSION = "2026-12-taslak-1";

const PROVIDER = "[UstaTakip işletenin unvanı, adresi ve iletişim bilgisi]";
const HOSTING = "[barındırma sağlayıcısı unvanı]";

export const DPA_TITLE = "Veri İşleme Sözleşmesi";

export const DPA_PARAGRAPHS: string[] = [
  `Taraflar: Bu hesabı açan işletme ("Dükkan", veri sorumlusu) ve ${PROVIDER} ("UstaTakip", veri işleyen).`,
  "1. Konu. UstaTakip, Dükkan adına ve talimatları doğrultusunda araç servis kayıtlarını (müşteri adı, telefon, plaka, araç bilgisi, yapılan işlem, ücret ve borç, fotoğraf) yazılım hizmeti olarak saklar ve işler.",
  "2. Amaç ve sınır. Veriler yalnızca Dükkan'ın servis kaydı tutma, geçmiş takibi, ödeme takibi ve bakım hatırlatması amaçlarıyla işlenir. UstaTakip verileri kendi amaçları için kullanmaz, satmaz, üçüncü kişilerle paylaşmaz.",
  `3. Barındırma ve aktarım. Veriler Türkiye'de bulunan ${HOSTING} sunucularında saklanır. UstaTakip, verileri Dükkan'ın yazılı onayı olmadan yurt dışına aktarmaz ve yurt dışından erişime açmaz.`,
  "4. Güvenlik (KVKK m.12). Dükkanlar arası veri ayrımı, şifreli bağlantı, rol ayrımı, denetim kaydı, günlük yedek ve düzenli geri yükleme testi, sunucu güvenlik güncellemeleri uygulanır.",
  "5. Gizlilik. UstaTakip çalışanları verilere yalnızca teknik destek için ve gerektiği kadar erişir; gizlilik yükümlülüğü görev sona erdikten sonra da sürer.",
  "6. İlgili kişi talepleri. Müşterilerin bilgi, düzeltme ve silme talepleri Dükkan'a iletilir. Dükkan kayıtları uygulama içinden düzeltebilir, silebilir ve \"Kayıtlarımı İndir\" ile kopya alabilir. UstaTakip talebe yardımcı olur.",
  "7. İhlal bildirimi. UstaTakip, verilerin hukuka aykırı ele geçirildiğini öğrenirse gecikmeksizin ve en geç 24 saat içinde Dükkan'a bildirir. İlgili kişilere ve Kurul'a bildirim Dükkan'ın sorumluluğundadır; UstaTakip gerekli bilgileri sağlar.",
  "8. Saklama ve imha. Servis kayıtları son işlem tarihinden itibaren 10 yıl saklanır, sonra otomatik silinir; Dükkan daha erken silebilir. Sözleşme sona erince veriler Dükkan'ın talebine göre iade edilir ve 30 gün içinde silinir; yedeklerdeki kopyalar 14 gün içinde silinir.",
  "9. Sorumluluk. Güvenlik tedbirlerinden Dükkan ve UstaTakip birlikte sorumludur (KVKK m.12/2); taraflar birbirine karşı kusurları oranında sorumludur.",
];
