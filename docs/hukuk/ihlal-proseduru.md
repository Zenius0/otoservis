# Veri İhlali Prosedürü — TASLAK

> **Taslaktır, hukuki görüş değildir.** Kanun: KVKK m.12/5 — kişisel verilerin hukuka aykırı yollarla başkaları tarafından elde edilmesi halinde veri sorumlusu bunu **en kısa sürede** ilgili kişiye ve Kurul'a bildirir. (Kurul'un 2019/10 sayılı kararındaki süre ayrıca doğrulanmalıdır.)

**İhlal şüphesi (ör. çalınan sunucu anahtarı, yetkisiz erişim, yanlış dükkana veri görünmesi, kayıp telefon):**
1. **Durdur (ilk saat):** Şüpheli hesabı/anahtarı kapatın; gerekirse `sh run.sh stop`. Kanıtı silmeyin (kayıtları saklayın).
2. **Kapsamı çıkar:** Denetim kaydı (`audit_log`), sunucu kayıtları ve yedeklerden hangi dükkanların/müşterilerin etkilendiğini belirleyin.
3. **Dükkanlara bildir (≤ [24] saat):** Etkilenen dükkan sahiplerine ne olduğunu, hangi verilerin etkilendiğini ve alınan önlemi yazılı bildirin. Sözleşme gereği ilgili kişilere ve Kurul'a bildirim dükkanındır; gerekli bilgileri hazır edin.
4. **Kurul'a bildirim:** Kurum'un yayımladığı ihlal bildirim formu/yolu ile yapılır (kvkk.gov.tr). Süre ve içerik için güncel Kurul kararına bakın.
5. **Düzelt:** Anahtarları değiştirin (`utils` altındaki anahtar üretme betikleri), parolaları sıfırlayın, açığı kapatın.
6. **Kayıt altına al:** Ne oldu, ne zaman fark edildi, kim bilgilendirildi, ne yapıldı. 3 yıl saklayın.
7. **Öğren:** Tekrar olmaması için bu belgeyi ve testleri güncelleyin.

**Telefon kaybı:** Usta şifresini değiştirmek için `reset-password.sh` ile sıfırlama ister; çalınan telefondaki oturum için şifre değişikliği yeterlidir.
