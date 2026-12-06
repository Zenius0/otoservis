import { daysUntil } from "./format";
import type { ServiceRecord, ShopData, Vehicle } from "./types";

/** Bakım tarihine bu kadar gün kala hatırlatma listesine düşer. */
export const REMINDER_WINDOW_DAYS = 30;
/** "Gönderildi" işaretli hatırlatma bu kadar gün sonra listeden kalkar. */
export const SENT_VISIBLE_DAYS = 14;

export type Reminder = {
  vehicle: Vehicle;
  record: ServiceRecord;
  /** Bu kayıttan sonra yeniden yapılmamış işlemler */
  services: string[];
  daysLeft: number;
};

/**
 * Her işlem ayrı takip edilir: bir hatırlatma ancak aynı işlem daha sonra
 * yeniden yapılırsa kapanır. Akü değişimi, triger hatırlatmasını silmez.
 */
export function getReminders({ vehicles, records }: ShopData, now = new Date()): Reminder[] {
  const reminders: Reminder[] = [];
  for (const vehicle of vehicles) {
    if (vehicle.noMessages) continue;
    const redone = new Set<string>();
    const history = records
      .filter((r) => r.vehicleId === vehicle.id)
      .sort((a, b) => Date.parse(b.serviceDate) - Date.parse(a.serviceDate));
    for (const record of history) {
      const keys = record.services.length ? record.services : [""];
      const open = keys.filter((k) => !redone.has(k));
      keys.forEach((k) => redone.add(k));
      if (!record.nextServiceDate || open.length === 0) continue;
      const daysLeft = daysUntil(record.nextServiceDate, now);
      if (daysLeft > REMINDER_WINDOW_DAYS) continue;
      const sent = record.reminderSentAt;
      if (sent && now.getTime() - Date.parse(sent) > SENT_VISIBLE_DAYS * 86_400_000) continue;
      reminders.push({ vehicle, record, services: open.filter(Boolean), daysLeft });
    }
  }
  return reminders.sort(
    (a, b) =>
      Number(!!a.record.reminderSentAt) - Number(!!b.record.reminderSentAt) || a.daysLeft - b.daysLeft,
  );
}
