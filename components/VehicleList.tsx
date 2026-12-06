"use client";

import { ChevronRight, Search } from "lucide-react";
import { useState } from "react";
import { formatDate, formatMoney } from "@/lib/format";
import { debtOf } from "@/lib/money";
import type { Vehicle } from "@/lib/types";
import { useTabResetKey } from "@/lib/tab-reset";
import { useShopData } from "@/lib/use-shop-data";
import { LoadState, SyncBanner } from "./LoadState";
import { PlateBadge } from "./PlateBadge";
import { VehicleDetail } from "./VehicleDetail";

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

  if (!data) return <LoadState error={error} onRetry={reload} />;

  const recordsOf = (id: string) =>
    data.records.filter((r) => r.vehicleId === id).sort((a, b) => Date.parse(b.serviceDate) - Date.parse(a.serviceDate));
  const open = (id: string | null) => { setSelectedId(id); window.scrollTo(0, 0); };

  const selected = data.vehicles.find((v) => v.id === selectedId);
  if (selected) {
    return <VehicleDetail vehicle={selected} records={recordsOf(selected.id)} customServices={data.customServices}
      onBack={() => open(null)} reload={reload} />;
  }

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
    </div>
  );
}
