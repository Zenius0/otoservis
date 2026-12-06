"use client";

import { Check, ChevronDown, Save } from "lucide-react";
import { useState } from "react";
import { newId } from "@/lib/format";
import Link from "next/link";
import { backupAgeDays } from "@/lib/backup";
import { getReminders } from "@/lib/reminders";
import { storage } from "@/lib/storage";
import { useShopData } from "@/lib/use-shop-data";
import type { Vehicle } from "@/lib/types";
import {
  CarFields, checkRecord, checkVehicle, CustomerFields, EMPTY_RECORD, EMPTY_VEHICLE,
  ExtraFields, ServiceFields, type RecordDraft, type VehicleDraft,
} from "./forms";
import { SyncBanner } from "./LoadState";
import { PlateInput } from "./PlateInput";
import { useAction } from "./ui";

const infoOf = (v: Vehicle): VehicleDraft => ({
  plate: v.plate, customerName: v.customerName, salutation: v.salutation, phone: v.phone,
  brand: v.brand, model: v.model, year: v.year,
});

export function NewRecordForm() {
  const { data, error, reload } = useShopData();
  const [vehicle, setVehicle] = useState(EMPTY_VEHICLE);
  const [record, setRecord] = useState(EMPTY_RECORD);
  const [more, setMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const { run, setNotice, toast } = useAction();

  const findVehicle = (plate: string) => data?.vehicles.find((v) => v.plate === plate);
  const known = findVehicle(vehicle.plate);
  const setV = (patch: Partial<VehicleDraft>) => setVehicle((v) => ({ ...v, ...patch }));
  const setR = (patch: Partial<RecordDraft>) => setRecord((r) => ({ ...r, ...patch }));

  function changePlate(plate: string) {
    setVehicle((current) => {
      const before = findVehicle(current.plate);
      const after = findVehicle(plate);
      // Önceki plakadan otomatik gelen bilgileri başka araca taşıma.
      const untouched = before && JSON.stringify(infoOf(before)) === JSON.stringify(current);
      const base = untouched ? EMPTY_VEHICLE : current;
      if (after && !base.customerName && !base.phone) return infoOf(after);
      return { ...base, plate };
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await run(async () => {
      const input = {
        ...checkVehicle(vehicle), ...checkRecord(record),
        recordId: newId(), serviceDate: new Date().toISOString(),
      };
      const { queued } = await storage.saveService(input);
      setNotice({ ok: true, text: queued ? "İnternet yok: telefona kaydedildi, bağlanınca gönderilecek" : `✓ ${input.plate} kaydedildi` });
      setVehicle(EMPTY_VEHICLE);
      setRecord(EMPTY_RECORD);
      setMore(false);
      await reload();
    });
    setSaving(false);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <h1 className="text-2xl font-extrabold">Yeni Kayıt</h1>
      {data && <SyncBanner data={data} />}
      {data && <Nudges data={data} />}
      {error && <p role="alert" className="card font-bold text-red-300">Veriler alınamadı: {error}</p>}

      <div>
        <span className="label">Plaka</span>
        <PlateInput label="Plaka" value={vehicle.plate} onChange={changePlate} />
        {known && (
          <p className="mt-2 flex items-center gap-2 font-semibold text-whatsapp">
            <Check size={20} /> Kayıtlı araç: {known.customerName}
          </p>
        )}
      </div>

      <CustomerFields draft={vehicle} set={setV} />
      <ServiceFields draft={record} set={setR} customServices={data?.customServices ?? []} baseDate={data ? new Date() : null} />

      <button type="button" aria-expanded={more} onClick={() => setMore(!more)}
        className="flex min-h-16 w-full cursor-pointer items-center justify-between rounded-xl border-2 border-line px-4 text-left text-lg font-bold">
        Ücret, km, araç, fotoğraf (isteğe bağlı)
        <ChevronDown size={28} className={more ? "rotate-180" : ""} />
      </button>
      {more && (
        <div className="space-y-5">
          <ExtraFields draft={record} set={setR} onError={(text) => setNotice({ ok: false, text })}
            onPhotos={(update) => setRecord((r) => ({ ...r, photos: update(r.photos) }))} />
          <CarFields draft={vehicle} set={setV} />
        </div>
      )}

      <button className="btn-primary" disabled={saving || !data}>
        <Save size={28} /> {saving ? "Kaydediliyor…" : "KAYDET"}
      </button>
      {toast}
    </form>
  );
}

/** Açılışta ustanın dikkatini çeken kısa uyarılar */
function Nudges({ data }: { data: NonNullable<ReturnType<typeof useShopData>["data"]> }) {
  const waiting = getReminders(data).filter((r) => !r.record.reminderSentAt).length;
  const age = storage.mode === "demo" && data.records.length > 0 ? backupAgeDays() : 0;
  return (
    <>
      {waiting > 0 && (
        <Link href="/hatirlatmalar" className="flex min-h-16 items-center justify-center rounded-xl bg-whatsapp px-3 text-center text-lg font-extrabold text-ink">
          {waiting} müşteriye bakım hatırlatması bekliyor →
        </Link>
      )}
      {age >= 7 && (
        <Link href="/ayarlar" className="block rounded-xl border-2 border-amber-300 p-3 text-center font-bold text-amber-300">
          Kayıtlar yalnızca bu telefonda. {Number.isFinite(age) ? `Son yedek ${age} gün önce.` : "Henüz yedek alınmadı."} Yedek almak için dokunun.
        </Link>
      )}
    </>
  );
}
