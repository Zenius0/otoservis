"use client";

import { Check, Trash2, Undo2 } from "lucide-react";
import { formatDate } from "@/lib/format";
import { reminderMessage, whatsappLink } from "@/lib/messages";
import { getReminders, REMINDER_WINDOW_DAYS, SENT_VISIBLE_DAYS, type Reminder } from "@/lib/reminders";
import { storage } from "@/lib/storage";
import type { RecordPatch } from "@/lib/storage-types";
import { useTabResetKey } from "@/lib/tab-reset";
import { useShopData } from "@/lib/use-shop-data";
import { useShop } from "./AuthGate";
import { LoadState, SyncBanner } from "./LoadState";
import { PlateBadge } from "./PlateBadge";
import { ConfirmButton, secondaryClass, useAction, WhatsAppButton } from "./ui";

/** Sekmeye her dokunuşta sayfa ana görünümüne döner. */
export function ReminderList() {
  return <ReminderListView key={useTabResetKey()} />;
}

function ReminderListView() {
  const { data, error, reload } = useShopData();
  const { run, toast } = useAction();

  if (!data) return <LoadState error={error} onRetry={reload} />;

  const reminders = getReminders(data);
  const waiting = reminders.filter((r) => !r.record.reminderSentAt).length;
  const update = (id: string, patch: RecordPatch) => run(async () => { await storage.updateRecord(id, patch); await reload(); });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Hatırlatmalar</h1>
        <p className="text-slate-300">Önümüzdeki {REMINDER_WINDOW_DAYS} gün ve gecikenler · {waiting} hatırlatma bekliyor</p>
        <p className="text-sm text-slate-400">Gönderilenler {SENT_VISIBLE_DAYS} gün sonra listeden kalkar.</p>
      </div>
      <SyncBanner data={data} />
      {reminders.length === 0 && <p className="card text-center text-lg">Yaklaşan bakım yok.</p>}
      <ul className="space-y-4">
        {reminders.map((reminder) => <ReminderCard key={reminder.record.id} reminder={reminder} update={update} />)}
      </ul>
      {toast}
    </div>
  );
}

function dueText(days: number) {
  if (days < 0) return `${-days} gün gecikti`;
  if (days === 0) return "Bugün";
  return `${days} gün kaldı`;
}

function ReminderCard({ reminder, update }: { reminder: Reminder; update: (id: string, patch: RecordPatch) => void }) {
  const { shopName } = useShop();
  const { vehicle, record, services, daysLeft } = reminder;
  const sent = !!record.reminderSentAt;

  return (
    <li className={`card space-y-3 ${sent ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PlateBadge plate={vehicle.plate} />
        <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${sent ? "bg-whatsapp text-ink" : daysLeft < 0 ? "bg-red-600 text-white" : "bg-amber-300 text-ink"}`}>
          {sent ? "Gönderildi ✓" : dueText(daysLeft)}
        </span>
      </div>
      <div>
        <p className="text-xl font-extrabold">{vehicle.customerName}</p>
        <p className="text-slate-300">{vehicle.phone}</p>
        <p className="text-slate-300">Bakım tarihi: {formatDate(record.nextServiceDate!)}</p>
        {services.length > 0 && <p className="font-bold">{services.join(", ")}</p>}
      </div>
      <WhatsAppButton href={whatsappLink(vehicle.phone, reminderMessage(reminder, shopName))}>WhatsApp&apos;tan Hatırlat</WhatsAppButton>
      <button onClick={() => update(record.id, { reminderSentAt: sent ? null : new Date().toISOString() })} className={secondaryClass}>
        {sent ? <><Undo2 size={22} /> Geri Al</> : <><Check size={22} /> Gönderildi Olarak İşaretle</>}
      </button>
      <ConfirmButton onConfirm={() => update(record.id, { nextServiceDate: null, reminderSentAt: null })}>
        <Trash2 size={20} /> Listeden Kaldır
      </ConfirmButton>
    </li>
  );
}
