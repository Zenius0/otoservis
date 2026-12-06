"use client";

import { ArrowLeft, BellOff, BellRing, CalendarClock, Pencil, Phone, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { ago, formatDate, formatMoney, formatNumber, parseNumber } from "@/lib/format";
import { privacyNotice } from "@/lib/kvkk";
import { summaryMessage, whatsappLink } from "@/lib/messages";
import { debtOf } from "@/lib/money";
import { storage } from "@/lib/storage";
import type { ServiceRecord, Vehicle } from "@/lib/types";
import { useShop } from "./AuthGate";
import { checkRecord, checkVehicle, ExtraFields, ServiceFields, STATUSES, toDraft, VehicleForm, type VehicleDraft, type RecordDraft } from "./forms";
import { PhotoGrid } from "./Photos";
import { PlateBadge } from "./PlateBadge";
import { ConfirmButton, secondaryClass, useAction, WhatsAppButton } from "./ui";

type Props = {
  vehicle: Vehicle; records: ServiceRecord[]; customServices: string[];
  onBack: () => void; reload: () => Promise<void>;
};

export function VehicleDetail({ vehicle, records, customServices, onBack, reload }: Props) {
  const [editing, setEditing] = useState<"vehicle" | string | null>(null);
  const [kmNow, setKmNow] = useState("");
  const { shopName, isOwner } = useShop();
  const { run, setNotice, toast } = useAction();
  const done = async () => { setEditing(null); await reload(); };
  const record = records.find((r) => r.id === editing);
  // İnternet bekleyen araç henüz sunucuda yok.
  const pending = vehicle.id.startsWith("bekleyen-");

  const back = (
    <button onClick={editing ? () => setEditing(null) : onBack} className="flex min-h-14 cursor-pointer items-center gap-2 rounded-xl border-2 border-line px-5 text-lg font-bold">
      <ArrowLeft size={24} /> {editing ? "Vazgeç" : "Geri"}
    </button>
  );

  if (editing === "vehicle") {
    return (
      <div className="space-y-5">
        {back}
        <EditVehicle vehicle={vehicle} run={run} done={done} />
        {isOwner && (
          <ConfirmButton onConfirm={() => run(async () => { await storage.deleteVehicle(vehicle.id); onBack(); await reload(); })}
            confirmText="Tüm geçmişiyle silinecek. Tekrar basın">
            <Trash2 size={22} /> Aracı ve Müşteriyi Sil
          </ConfirmButton>
        )}
        {toast}
      </div>
    );
  }

  if (record) {
    return (
      <div className="space-y-5">
        {back}
        <EditRecord record={record} customServices={customServices} run={run} done={done}
          onError={(text) => setNotice({ ok: false, text })} />
        {isOwner && (
          <ConfirmButton onConfirm={() => run(async () => { await storage.deleteRecord(record.id); await done(); })}>
            <Trash2 size={22} /> Bu İşlemi Sil
          </ConfirmButton>
        )}
        {toast}
      </div>
    );
  }

  const debt = records.reduce((sum, r) => sum + debtOf(r), 0);
  const currentKm = parseNumber(kmNow);
  const withParts = records.filter((r) => r.parts).slice(0, 4);
  return (
    <div className="space-y-4">
      {back}
      <section className="card space-y-3">
        <PlateBadge plate={vehicle.plate} />
        <h1 className="text-2xl font-extrabold">{vehicle.customerName} {vehicle.salutation}</h1>
        <p className="text-slate-300">{[vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(" ")}</p>
        {debt > 0 && <p className="text-xl font-extrabold text-amber-300">Toplam borç: {formatMoney(debt)}</p>}
        <a href={`tel:${vehicle.phone.replace(/\s/g, "")}`} className="flex min-h-14 items-center justify-center gap-3 rounded-xl bg-accent text-lg font-extrabold text-ink">
          <Phone size={24} /> {vehicle.phone}
        </a>
        {!pending && (
          <>
            <button className={secondaryClass} onClick={() => setEditing("vehicle")}><Pencil size={22} /> Bilgileri Düzelt</button>
            <button className={secondaryClass} aria-pressed={vehicle.noMessages}
              onClick={() => run(async () => { await storage.updateVehicle(vehicle.id, { noMessages: !vehicle.noMessages }); await reload(); })}>
              {vehicle.noMessages ? <><BellOff size={22} /> Hatırlatma istemiyor (aç)</> : <><BellRing size={22} /> Hatırlatma açık (kapat)</>}
            </button>
          </>
        )}
        <a className={secondaryClass} target="_blank" rel="noopener noreferrer" href={whatsappLink(vehicle.phone, privacyNotice(shopName))}>
          KVKK Metnini Gönder
        </a>
      </section>

      {withParts.length > 0 && (
        <section className="card space-y-3 border-accent">
          <h2 className="text-xl font-extrabold text-accent">Son Takılan Parçalar</h2>
          {withParts.map((r) => (
            <p key={r.id}>
              <span className="font-bold">{r.parts}</span>
              <span className="block text-slate-300">
                {[r.services.join(", "), ago(r.serviceDate), r.km !== null ? `${formatNumber(r.km)} km` : ""].filter(Boolean).join(" · ")}
              </span>
            </p>
          ))}
        </section>
      )}

      <label className="block">
        <span className="label">Aracın şu anki km&apos;si (müşteri gelince girin)</span>
        <input className="field" inputMode="numeric" placeholder="99.500" autoComplete="off"
          value={currentKm ? formatNumber(currentKm) : ""} onChange={(e) => setKmNow(e.target.value)} />
      </label>

      <h2 className="text-xl font-extrabold">Yapılan İşlemler ({records.length})</h2>
      <ol className="space-y-3">
        {records.map((r) => (
          <li key={r.id} className="card space-y-2 border-l-4 border-l-accent">
            <p className="flex items-center justify-between gap-2 text-lg font-extrabold">
              <span>{formatDate(r.serviceDate)}<span className="block text-sm font-semibold text-slate-300">{ago(r.serviceDate)}</span></span>
              {r.status !== "teslim" && <span className="rounded-full bg-amber-300 px-3 py-1 text-sm text-ink">{STATUSES.find((s) => s.value === r.status)?.label}</span>}
            </p>
            <p className="flex flex-wrap gap-2">
              {r.services.map((s) => <span key={s} className="rounded-lg bg-line px-3 py-1 font-semibold">{s}</span>)}
            </p>
            {r.note && <p className="text-slate-200">{r.note}</p>}
            {r.parts && <p className="font-semibold text-white">Parça: {r.parts}</p>}
            {r.km !== null && (
              <p>
                {formatNumber(r.km)} km
                {currentKm !== null && currentKm >= r.km && <strong className="text-accent"> · bu işlemden beri +{formatNumber(currentKm - r.km)} km</strong>}
              </p>
            )}
            {r.price !== null && (
              <p className="font-bold">{formatMoney(r.price)} · {debtOf(r) ? <span className="text-amber-300">Kalan {formatMoney(debtOf(r))}</span> : <span className="text-whatsapp">Ödendi</span>}</p>
            )}
            {(r.nextServiceDate || r.nextKm !== null) && (
              <p className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                <CalendarClock size={18} /> Sonraki bakım: {[r.nextKm !== null ? `${formatNumber(r.nextKm)} km` : "", r.nextServiceDate ? formatDate(r.nextServiceDate) : ""].filter(Boolean).join(" veya ")}
              </p>
            )}
            <PhotoGrid ids={r.photos} />
            <WhatsAppButton small href={whatsappLink(vehicle.phone, summaryMessage(vehicle, r, shopName))}>İş Özetini Gönder</WhatsAppButton>
            {!pending && <button className={secondaryClass} onClick={() => { setEditing(r.id); window.scrollTo(0, 0); }}><Pencil size={22} /> Düzelt</button>}
          </li>
        ))}
      </ol>
      {!pending && (
        isOwner ? (
          <ConfirmButton onConfirm={() => run(async () => { await storage.deleteVehicle(vehicle.id); onBack(); await reload(); })}
            confirmText="Tüm geçmişiyle silinecek. Tekrar basın">
            <Trash2 size={22} /> Bu Aracı ve Müşteriyi Sil
          </ConfirmButton>
        ) : (
          <p className="text-center text-sm text-slate-400">Araç silmek için usta hesabıyla girin.</p>
        )
      )}
      {toast}
    </div>
  );
}

type Run = ReturnType<typeof useAction>["run"];

function EditVehicle({ vehicle, run, done }: { vehicle: Vehicle; run: Run; done: () => Promise<void> }) {
  const [draft, setDraft] = useState<VehicleDraft>(vehicle);
  return (
    <form noValidate className="space-y-5" onSubmit={(e) => {
      e.preventDefault();
      void run(async () => {
        await storage.updateVehicle(vehicle.id, checkVehicle(draft, draft.plate === vehicle.plate));
        await done();
      });
    }}>
      <h1 className="text-2xl font-extrabold">Bilgileri Düzelt</h1>
      <VehicleForm draft={draft} set={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
      <button className="btn-primary"><Save size={28} /> Değişikliği Kaydet</button>
    </form>
  );
}

function EditRecord({ record, customServices, run, done, onError }: {
  record: ServiceRecord; customServices: string[]; run: Run; done: () => Promise<void>; onError: (m: string) => void;
}) {
  const [draft, setDraft] = useState<RecordDraft>(() => toDraft(record));
  const set = (patch: Partial<RecordDraft>) => setDraft((d) => ({ ...d, ...patch }));
  return (
    <form noValidate className="space-y-5" onSubmit={(e) => {
      e.preventDefault();
      void run(async () => {
        const next = checkRecord(draft);
        const dateChanged = next.nextServiceDate !== record.nextServiceDate;
        await storage.updateRecord(record.id, { ...next, ...(dateChanged ? { reminderSentAt: null } : {}) });
        await done();
      });
    }}>
      <h1 className="text-2xl font-extrabold">İşlemi Düzelt · {formatDate(record.serviceDate)}</h1>
      <ServiceFields draft={draft} set={set} customServices={customServices} baseDate={new Date(record.serviceDate)} />
      <ExtraFields draft={draft} set={set} onError={onError} onPhotos={(update) => setDraft((d) => ({ ...d, photos: update(d.photos) }))} />
      <button className="btn-primary"><Save size={28} /> Değişikliği Kaydet</button>
    </form>
  );
}
