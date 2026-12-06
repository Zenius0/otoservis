import { addMonths, toDateKey } from "./format";
import type { ServiceRecord, ShopData, Vehicle } from "./types";

/**
 * Örnek veriler bugüne göre üretilir; böylece hatırlatma listesi hep dolu gelir.
 * Telefonlar, gerçek birine mesaj gitmesin diye kurgusaldır.
 */
export function createDemoData(today = new Date()): ShopData {
  const daysFromNow = (days: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, 10, 30);
  const monthsAgo = (months: number) => addMonths(today, -months).toISOString();

  const car = (
    id: string, plate: string, customerName: string, salutation: Vehicle["salutation"],
    brand: string, model: string, year: string,
  ): Vehicle => ({
    id, plate, customerName, salutation, brand, model, year,
    phone: `0500 000 00 0${id.slice(1)}`, noMessages: false,
  });

  const vehicles = [
    car("v1", "06 ABC 123", "Mehmet Yılmaz", "Bey", "Renault", "Clio", "2018"),
    car("v2", "06 YGT 45", "Yiğit Demir", "Bey", "Fiat", "Egea", "2021"),
    car("v3", "06 MHT 890", "Murat Hakan Tekin", "Bey", "Volkswagen", "Passat", "2015"),
    car("v4", "06 EKR 512", "Emre Karaca", "Bey", "Ford", "Focus", "2017"),
    car("v5", "06 SN 2741", "Selin Çelik", "Hanım", "Toyota", "Corolla", "2019"),
  ];

  const record = (
    id: string, vehicleId: string, serviceDate: string, services: string[], note: string,
    nextInDays: number | null, extra: Partial<ServiceRecord> = {},
  ): ServiceRecord => ({
    id, vehicleId, serviceDate, services, note,
    nextServiceDate: nextInDays === null ? null : toDateKey(daysFromNow(nextInDays)),
    reminderSentAt: null, km: null, price: null, paid: 0, status: "teslim", photos: [], parts: "", nextKm: null,
    ...extra,
  });

  const paid = (price: number) => ({ price, paid: price });

  const records = [
    record("r1", "v1", monthsAgo(6), ["Periyodik Yağ & Filtre Bakımı"], "Hava ve polen filtresi de değişti.", 3, { km: 84200, nextKm: 94200, parts: "Castrol Edge 5W-30 (4 lt), Mann yağ filtresi", ...paid(3200) }),
    record("r2", "v1", monthsAgo(14), ["Fren Balatası Kontrol / Değişim", "Genel Kontrol"], "Diskler iyi durumda.", null, { km: 71000, parts: "TRW ön balata", ...paid(2100) }),
    record("r3", "v2", monthsAgo(3), ["Genel Kontrol"], "Uzun yol öncesi kontrol.", 12, paid(750)),
    record("r4", "v3", monthsAgo(12), ["Triger Seti & Ağır Bakım", "Periyodik Yağ & Filtre Bakımı"], "Devirdaim birlikte değişti.", -5, { km: 120500, nextKm: 180500, parts: "Gates triger seti, SKF devirdaim", price: 11500, paid: 7000 }),
    record("r5", "v3", monthsAgo(20), ["Akü / Mevsimlik Bakım"], "72 Ah akü takıldı.", null, paid(2800)),
    record("r6", "v4", monthsAgo(1), ["Akü / Mevsimlik Bakım"], "Eski akü marş basmıyordu.", 150, { price: 3400, paid: 0 }),
    record("r7", "v5", monthsAgo(5), ["Fren Balatası Kontrol / Değişim"], "Arka balatalar değişti.", 25, { km: 56300, ...paid(1900) }),
    record("r8", "v4", today.toISOString(), ["Genel Kontrol"], "Önden ses geliyor, bakılacak.", null, { status: "bekliyor" }),
  ];

  return { vehicles, records, customServices: [] };
}
