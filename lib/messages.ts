import { formatDate, formatMoney, formatNumber } from "./format";
import { debtOf } from "./money";
import type { Reminder } from "./reminders";
import type { ServiceRecord, Vehicle } from "./types";

export function whatsappLink(phone: string, message: string): string {
  const number = `90${phone.replace(/\D/g, "").replace(/^0/, "")}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

const greet = (v: Vehicle) => `Merhaba ${v.customerName} ${v.salutation},`;

/** "11 ay", "1 yıl 2 ay", "20 gün" */
export function elapsedText(iso: string, now = new Date()): string {
  const days = Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 86_400_000));
  if (days < 30) return `${Math.max(days, 1)} gün`;
  const months = Math.round(days / 30.44);
  if (months < 12) return `${months} ay`;
  const y = Math.floor(months / 12), m = months % 12;
  return m ? `${y} yıl ${m} ay` : `${y} yıl`;
}

/**
 * Bakım hatırlatmasına bilerek kampanya/indirim eklenmez: tanıtım içeren mesaj
 * ticari ileti onayı gerektirebilir (bkz. docs/KVKK.md).
 */
export function reminderMessage({ vehicle, services, record }: Reminder, shopName: string, now = new Date()): string {
  const what = services.length ? services.join(", ") : "periyodik bakım";
  const suffix = services.length ? " üzerinden" : "ından";
  return `${greet(vehicle)} ${vehicle.plate} plakalı aracınızın ${what}${suffix} ${elapsedText(record.serviceDate, now)} geçti. Güvenliğiniz ve periyodik kontrolünüz için dükkanımıza bekleriz. - ${shopName} (Hatırlatma almak istemiyorsanız İPTAL yazabilirsiniz)`;
}

export function summaryMessage(vehicle: Vehicle, r: ServiceRecord, shopName: string): string {
  const lines = [
    `${greet(vehicle)} ${vehicle.plate} plakalı aracınızın işlem özeti:`,
    `Tarih: ${formatDate(r.serviceDate)}`,
    r.services.length ? `Yapılan: ${r.services.join(", ")}` : "",
    r.note ? `Not: ${r.note}` : "",
    r.parts ? `Parça: ${r.parts}` : "",
    r.km !== null ? `Km: ${formatNumber(r.km)}` : "",
    r.price !== null ? `Tutar: ${formatMoney(r.price)}` : "",
    r.price !== null ? (debtOf(r) ? `Kalan: ${formatMoney(debtOf(r))}` : "Ödendi") : "",
    r.nextServiceDate || r.nextKm !== null
      ? `Sonraki bakım: ${[r.nextKm !== null ? `${formatNumber(r.nextKm)} km` : "", r.nextServiceDate ? formatDate(r.nextServiceDate) : ""].filter(Boolean).join(" veya ")}`
      : "",
    `- ${shopName}`,
  ];
  return lines.filter(Boolean).join("\n");
}

export const readyMessage = (v: Vehicle, shopName: string) =>
  `${greet(v)} ${v.plate} plakalı aracınız hazırdır, teslim alabilirsiniz. - ${shopName}`;

export const debtMessage = (v: Vehicle, total: number, shopName: string) =>
  `${greet(v)} ${v.plate} plakalı aracınızın işleminden kalan ödemeniz ${formatMoney(total)}. Uygun olduğunuzda bekleriz. - ${shopName}`;
