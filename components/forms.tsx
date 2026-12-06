"use client";

import { addMonths, formatNumber, formatPhone, isValidPhone, isValidPlate, parseNumber, toDateKey } from "@/lib/format";
import type { RecordInfo, Salutation, Status, VehicleInfo } from "@/lib/types";
import { PhotoPicker } from "./Photos";
import { PlateInput } from "./PlateInput";
import { choiceClass, Choices, Field } from "./ui";

/** Standart bakım türleri ve otomatik hatırlatma periyotları (ay). */
export const SERVICE_PERIODS: Record<string, number> = {
  "Periyodik Yağ & Filtre Bakımı": 12,
  "Fren Balatası Kontrol / Değişim": 6,
  "Klima Gazı & Polen Filtresi": 12,
  "Akü / Mevsimlik Bakım": 6,
  "Triger Seti & Ağır Bakım": 36,
};
export const DEFAULT_SERVICES = Object.keys(SERVICE_PERIODS);

/** Seçili işlemlerden en yakın periyot (özel etiketlerin periyodu yoktur). */
export function autoMonths(services: string[]): number | null {
  const m = services.map((s) => SERVICE_PERIODS[s]).filter((x): x is number => x !== undefined);
  return m.length ? Math.min(...m) : null;
}

const monthsLabel = (m: number) => (m % 12 === 0 ? (m === 12 ? "1 Yıl" : `${m / 12} Yıl`) : `${m} Ay`);
const dotDate = (key: string) => key.split("-").reverse().join(".");

export const STATUSES: { value: Status; label: string }[] = [
  { value: "teslim", label: "Teslim Edildi" },
  { value: "bekliyor", label: "Bekliyor" },
  { value: "yapiliyor", label: "Yapılıyor" },
  { value: "hazir", label: "Hazır" },
];

const NEXT_OPTIONS = [
  { months: 3, label: "3 Ay Sonra" },
  { months: 6, label: "6 Ay Sonra" },
  { months: 12, label: "1 Yıl Sonra" },
];

// ---------- Araç ve müşteri ----------

export type VehicleDraft = Omit<VehicleInfo, "salutation"> & { salutation: Salutation | null };

export const EMPTY_VEHICLE: VehicleDraft = {
  plate: "", customerName: "", salutation: null, phone: "", brand: "", model: "", year: "",
};

export function checkVehicle(d: VehicleDraft, plateUnchanged = false): VehicleInfo {
  if (!plateUnchanged && !isValidPlate(d.plate)) throw new Error("Plakayı kontrol edin (örn. 06 ABC 123)");
  if (!d.customerName.trim()) throw new Error("Müşteri adını yazın");
  if (!d.salutation) throw new Error("Bey veya Hanım seçin");
  if (!isValidPhone(d.phone)) throw new Error("Telefonu 05XX XXX XX XX şeklinde yazın");
  return {
    plate: d.plate, salutation: d.salutation, phone: formatPhone(d.phone),
    customerName: d.customerName.trim(), brand: d.brand.trim(), model: d.model.trim(), year: d.year,
  };
}

type DraftProps<T> = { draft: T; set: (patch: Partial<T>) => void };

export function CustomerFields({ draft, set }: DraftProps<VehicleDraft>) {
  return (
    <>
      <Field label="Müşteri Adı" placeholder="Ad Soyad" value={draft.customerName}
        onChange={(e) => set({ customerName: e.target.value })} />
      <Choices label="Hitap" value={draft.salutation} onChange={(salutation) => set({ salutation })}
        options={[{ value: "Bey", label: "Bey" }, { value: "Hanım", label: "Hanım" }]} />
      <Field label="Telefon" type="tel" inputMode="numeric" placeholder="05XX XXX XX XX" value={draft.phone}
        onChange={(e) => set({ phone: formatPhone(e.target.value) })} />
    </>
  );
}

export function CarFields({ draft, set }: DraftProps<VehicleDraft>) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Marka" placeholder="Renault" value={draft.brand} onChange={(e) => set({ brand: e.target.value })} />
        <Field label="Model" placeholder="Clio" value={draft.model} onChange={(e) => set({ model: e.target.value })} />
      </div>
      <Field label="Model Yılı" inputMode="numeric" placeholder="2018" value={draft.year}
        onChange={(e) => set({ year: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
    </>
  );
}

export function VehicleForm({ draft, set }: DraftProps<VehicleDraft>) {
  return (
    <>
      <div>
        <span className="label">Plaka</span>
        <PlateInput label="Plaka" value={draft.plate} onChange={(plate) => set({ plate })} />
      </div>
      <CustomerFields draft={draft} set={set} />
      <CarFields draft={draft} set={set} />
    </>
  );
}

// ---------- Yapılan iş ----------

export type RecordDraft = {
  services: string[]; note: string; km: string; nextKm: string; parts: string; price: string;
  payment: "odendi" | "veresiye" | null; paid: string;
  status: Status; nextServiceDate: string | null; photos: string[];
  /** Usta süreyi elle seçtiyse otomatik periyot ezmez. */
  periodManual: boolean;
};

export const EMPTY_RECORD: RecordDraft = {
  services: [], note: "", km: "", nextKm: "", parts: "", price: "", payment: null, paid: "",
  status: "teslim", nextServiceDate: null, photos: [], periodManual: false,
};

export function toDraft(r: RecordInfo): RecordDraft {
  const settled = r.price !== null && r.paid >= r.price;
  return {
    services: r.services, note: r.note, status: r.status, nextServiceDate: r.nextServiceDate, photos: r.photos, periodManual: true,
    km: r.km?.toString() ?? "", nextKm: r.nextKm?.toString() ?? "", parts: r.parts,
    price: r.price?.toString() ?? "",
    payment: r.price === null ? null : settled ? "odendi" : "veresiye",
    paid: !settled && r.paid ? r.paid.toString() : "",
  };
}

export function checkRecord(d: RecordDraft): RecordInfo {
  const price = parseNumber(d.price);
  if (!d.services.length && !d.note.trim()) throw new Error("Yapılan işlemi seçin veya not yazın");
  if (price !== null && !d.payment) throw new Error("Ücret için Ödendi veya Veresiye seçin");
  const km = parseNumber(d.km);
  const nextKm = parseNumber(d.nextKm);
  if (km !== null && nextKm !== null && nextKm <= km) throw new Error("Sonraki bakım km'si şimdiki km'den büyük olmalı");
  const paid = price === null ? 0 : d.payment === "odendi" ? price : (parseNumber(d.paid) ?? 0);
  if (price !== null && paid > price) throw new Error("Alınan para ücretten fazla olamaz");
  return {
    services: d.services, note: d.note.trim(), km, nextKm, parts: d.parts.trim(), price, paid,
    status: d.status, nextServiceDate: d.nextServiceDate, photos: d.photos,
  };
}

type RecordProps = DraftProps<RecordDraft> & {
  customServices: string[];
  /** Sonraki bakım bu tarihten sayılır. Ön derlemede saat okunmasın diye veri gelene kadar null. */
  baseDate: Date | null;
};

export function ServiceFields({ draft, set, customServices, baseDate }: RecordProps) {
  // Ayarlardan silinmiş olsa da kayıtta seçili etiket görünmeye devam eder.
  const names = [...new Set([...DEFAULT_SERVICES, ...customServices, ...draft.services])];
  const dateFor = (months: number) => (baseDate ? toDateKey(addMonths(baseDate, months)) : null);
  const toggle = (name: string) => {
    const services = draft.services.includes(name) ? draft.services.filter((s) => s !== name) : [...draft.services, name];
    const months = autoMonths(services);
    set(draft.periodManual || !baseDate ? { services } : { services, nextServiceDate: months ? dateFor(months) : null });
  };
  const chosen = [3, 6, 12, 36].find((m) => dateFor(m) === draft.nextServiceDate);
  const auto = autoMonths(draft.services);

  return (
    <>
      <fieldset>
        <legend className="label">Yapılan İşlem</legend>
        <div className="grid grid-cols-2 gap-3">
          {names.map((name) => (
            <button key={name} type="button" aria-pressed={draft.services.includes(name)} onClick={() => toggle(name)}
              className={`${choiceClass(draft.services.includes(name))} last:odd:col-span-2`}>
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="rounded-xl border-2 border-orange-500 bg-orange-500/10 p-3 text-white" aria-live="polite">
        {draft.nextServiceDate ? (
          <p className="font-bold">
            {draft.periodManual ? "Hatırlatma" : "Otomatik Takvim"}: {chosen ? `${monthsLabel(chosen)} Sonra (${dotDate(draft.nextServiceDate)})` : dotDate(draft.nextServiceDate)} hatırlatma kurulacak.
          </p>
        ) : (
          <p className="text-slate-300">
            {draft.services.length && !draft.periodManual && auto === null
              ? "Bu işlem için otomatik süre yok; aşağıdan süre seçebilirsiniz."
              : "İşlem seçince hatırlatma tarihi otomatik kurulur."}
          </p>
        )}
      </div>
      <fieldset>
        <legend className="label">Süreyi Değiştir</legend>
        <div className="grid grid-cols-3 gap-3">
          {NEXT_OPTIONS.map((o) => {
            const date = dateFor(o.months);
            const selected = date !== null && draft.nextServiceDate === date;
            return (
              <button key={o.months} type="button" aria-pressed={selected}
                onClick={() => set({ periodManual: true, nextServiceDate: selected ? null : date })} className={choiceClass(selected)}>
                {o.label}
              </button>
            );
          })}
        </div>
        <div className="mt-1 flex flex-wrap gap-2 text-slate-300">
          {draft.nextServiceDate && (
            <button type="button" className="min-h-11 px-2 font-bold underline" onClick={() => set({ periodManual: true, nextServiceDate: null })}>Hatırlatmayı Kaldır</button>
          )}
          {draft.periodManual && !!draft.services.length && baseDate && (
            <button type="button" className="min-h-11 px-2 font-bold underline"
              onClick={() => set({ periodManual: false, nextServiceDate: auto ? dateFor(auto) : null })}>Otomatiğe Dön</button>
          )}
        </div>
      </fieldset>
      <label className="block">
        <span className="label">Kısa Not (isteğe bağlı)</span>
        <textarea className="field h-24 py-3" placeholder="Takılan parça, şikayet…" value={draft.note}
          onChange={(e) => set({ note: e.target.value })} />
      </label>
    </>
  );
}

export function ExtraFields({ draft, set, onPhotos, onError }: DraftProps<RecordDraft> & {
  onPhotos: (update: (ids: string[]) => string[]) => void; onError: (message: string) => void;
}) {
  const number = (key: "km" | "nextKm" | "price" | "paid") => ({
    inputMode: "numeric" as const,
    value: draft[key] ? formatNumber(Number(draft[key])) : "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [key]: parseNumber(e.target.value)?.toString() ?? "" }),
  });
  return (
    <>
      <Field label="Takılan parça / marka" placeholder="Castrol 5W-30, Mann filtre" value={draft.parts}
        onChange={(e) => set({ parts: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Kilometre (isteğe bağlı)" placeholder="84.200" {...number("km")} />
        <Field label="Ücret (TL)" placeholder="2.500" {...number("price")} />
      </div>
      <div>
        <Field label="Sonraki bakım km" placeholder="94.200" {...number("nextKm")} />
        {draft.km && (
          <div className="mt-2 grid grid-cols-2 gap-3">
            {[10_000, 15_000].map((step) => (
              <button key={step} type="button" className={choiceClass(draft.nextKm === String(Number(draft.km) + step))}
                onClick={() => set({ nextKm: String(Number(draft.km) + step) })}>
                +{formatNumber(step)} km
              </button>
            ))}
          </div>
        )}
      </div>
      {draft.price && (
        <>
          <Choices label="Ödeme" value={draft.payment} onChange={(payment) => set({ payment })}
            options={[{ value: "odendi", label: "Ödendi" }, { value: "veresiye", label: "Veresiye" }]} />
          {draft.payment === "veresiye" && <Field label="Şimdi Alınan (TL)" placeholder="0" {...number("paid")} />}
        </>
      )}
      <Choices label="Araç Durumu" options={STATUSES} value={draft.status} onChange={(status) => set({ status })} />
      <PhotoPicker ids={draft.photos} onChange={onPhotos} onError={onError} />
    </>
  );
}
