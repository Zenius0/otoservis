"use client";

import { ChevronRight, Search } from "lucide-react";
import { useState } from "react";
import { formatDate, formatMoney } from "@/lib/format";
import { readyMessage, whatsappLink } from "@/lib/messages";
import { debtOf } from "@/lib/money";
import { storage } from "@/lib/storage";
import type { ServiceRecord, Status, Vehicle } from "@/lib/types";
import { useTabResetKey } from "@/lib/tab-reset";
import { useShopData } from "@/lib/use-shop-data";
import { useShop } from "./AuthGate";
import { LoadState, SyncBanner } from "./LoadState";
import { PlateBadge } from "./PlateBadge";
import { useAction, WhatsAppButton } from "./ui";
import { VehicleDetail } from "./VehicleDetail";

const NEXT_STEP: Record<Exclude<Status, "teslim">, { status: Status; label: string; now: string }> = {
  bekliyor: { status: "yapiliyor", label: "İşe Başla", now: "Bekliyor" },
  yapiliyor: { status: "hazir", label: "Hazır Oldu", now: "Yapılıyor" },
  hazir: { status: "teslim", label: "Teslim Et", now: "Hazır" },
};

/** Plakanın bir parçası, isim veya telefon */
function matches(v: Vehicle, query: string) {
  const q = query.trim().toLocaleLowerCase("tr");
  if (!q) return true;
  const compact = q.replace(/\s/g, "");
  const plate = v.plate.replace(/\s/g, "").toLocaleLowerCase("en");
  return (
    plate.includes(compact.replace(/ı|İ/g, "i")) ||
    v.customerName.toLocaleLowerCase("tr").includes(q) ||
    (/^\d{3,}$/.test(compact) && v.phone.replace(/\s/g, "").includes(compact))
  );
}

/** Sekmeye her dokunuşta sayfa ana görünümüne döner. */
export function VehicleList() {
  return <VehicleListView key={useTabResetKey()} />;
}

function VehicleListView() {
  const { data, error, reload } = useShopData();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { shopName } = useShop();
  const { run, toast } = useAction();

  if (!data) return <LoadState error={error} onRetry={reload} />;

  const recordsOf = (id: string) =>
    data.records.filter((r) => r.vehicleId === id).sort((a, b) => Date.parse(b.serviceDate) - Date.parse(a.serviceDate));
  const open = (id: string | null) => { setSelectedId(id); window.scrollTo(0, 0); };

  const selected = data.vehicles.find((v) => v.id === selectedId);
  if (selected) {
    return <VehicleDetail vehicle={selected} records={recordsOf(selected.id)} customServices={data.customServices}
      onBack={() => open(null)} reload={reload} />;
  }

  const inShop = data.records
    .filter((r): r is ServiceRecord & { status: keyof typeof NEXT_STEP } => r.status !== "teslim")
    .sort((a, b) => Date.parse(a.serviceDate) - Date.parse(b.serviceDate));
  const found = data.vehicles
    .filter((v) => matches(v, query))
    .map((vehicle) => ({ vehicle, records: recordsOf(vehicle.id) }))
    .sort((a, b) => Date.parse(b.records[0]?.serviceDate ?? "0") - Date.parse(a.records[0]?.serviceDate ?? "0"));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Araçlar</h1>
      <SyncBanner data={data} />
      <label className="flex h-20 items-center overflow-hidden rounded-xl bg-white ring-2 ring-slate-300 focus-within:ring-4 focus-within:ring-accent">
        <span aria-hidden className="flex h-full w-12 shrink-0 items-center justify-center bg-[#003399] text-white"><Search /></span>
        <input aria-label="Plaka, isim veya telefon ara" placeholder="Plaka, isim, telefon" value={query}
          onChange={(e) => setQuery(e.target.value)} autoComplete="off" spellCheck={false}
          className="w-full min-w-0 bg-transparent px-3 text-2xl font-black text-black outline-none placeholder:text-lg placeholder:font-semibold placeholder:text-slate-500" />
      </label>

      {!query && inShop.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-accent">İçerideki Araçlar ({inShop.length})</h2>
          {inShop.map((record) => {
            const vehicle = data.vehicles.find((v) => v.id === record.vehicleId);
            if (!vehicle) return null;
            const step = NEXT_STEP[record.status];
            return (
              <div key={record.id} className="card space-y-3 border-accent">
                <button onClick={() => open(vehicle.id)} className="flex w-full cursor-pointer items-center justify-between gap-2 text-left">
                  <PlateBadge plate={vehicle.plate} />
                  <span className="rounded-full bg-amber-300 px-3 py-1 text-sm font-extrabold text-ink">{step.now}</span>
                </button>
                <p className="font-bold">{vehicle.customerName} · {[...record.services, record.note].filter(Boolean).join(", ")}</p>
                {record.status === "hazir" && (
                  <WhatsAppButton small href={whatsappLink(vehicle.phone, readyMessage(vehicle, shopName))}>Aracınız Hazır Mesajı</WhatsAppButton>
                )}
                <button className="btn-primary" onClick={() => run(async () => { await storage.updateRecord(record.id, { status: step.status }); await reload(); })}>
                  {step.label}
                </button>
              </div>
            );
          })}
          <h2 className="pt-2 text-xl font-extrabold">Tüm Araçlar</h2>
        </section>
      )}

      {found.length === 0 && <p className="card text-center text-lg">{data.vehicles.length ? "Araç bulunamadı." : "Henüz kayıt yok. İlk aracı Yeni Kayıt'tan ekleyin."}</p>}
      <ul className="space-y-3">
        {found.map(({ vehicle, records }) => {
          const debt = records.reduce((sum, r) => sum + debtOf(r), 0);
          return (
            <li key={vehicle.id}>
              <button onClick={() => open(vehicle.id)} className="card flex w-full cursor-pointer items-center gap-3 text-left active:border-accent">
                <span className="min-w-0 flex-1">
                  <PlateBadge plate={vehicle.plate} />
                  <span className="mt-2 block truncate text-lg font-bold">{vehicle.customerName}</span>
                  <span className="block truncate text-slate-300">{[vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(" ")}</span>
                  {records[0] && <span className="block text-slate-300">Son işlem: {formatDate(records[0].serviceDate)}</span>}
                  {debt > 0 && <span className="block font-bold text-amber-300">Borç: {formatMoney(debt)}</span>}
                </span>
                <ChevronRight size={32} className="shrink-0 text-accent" />
              </button>
            </li>
          );
        })}
      </ul>
      {toast}
    </div>
  );
}
