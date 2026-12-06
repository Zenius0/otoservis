"use client";

import { useState } from "react";
import { formatDate, formatMoney, formatNumber, parseNumber } from "@/lib/format";
import { debtMessage, whatsappLink } from "@/lib/messages";
import { debtOf, getDebtors, splitPayment, type Debtor } from "@/lib/money";
import { storage } from "@/lib/storage";
import { useTabResetKey } from "@/lib/tab-reset";
import { useShopData } from "@/lib/use-shop-data";
import { useShop } from "./AuthGate";
import { LoadState, SyncBanner } from "./LoadState";
import { PlateBadge } from "./PlateBadge";
import { ConfirmButton, secondaryClass, useAction, WhatsAppButton } from "./ui";

/** Sekmeye her dokunuşta sayfa ana görünümüne döner. */
export function DebtList() {
  return <DebtListView key={useTabResetKey()} />;
}

function DebtListView() {
  const { data, error, reload } = useShopData();
  const { run, toast } = useAction();

  if (!data) return <LoadState error={error} onRetry={reload} />;
  const debtors = getDebtors(data);

  const collect = (debtor: Debtor, amount: number) =>
    run(async () => {
      for (const u of splitPayment(debtor.records, amount)) await storage.updateRecord(u.id, { paid: u.paid });
    }, `${formatMoney(amount)} alındı`).finally(reload);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Veresiye</h1>
      <SyncBanner data={data} />
      <p className="card text-lg">Toplam alacak: <strong className="text-2xl text-amber-300">{formatMoney(debtors.reduce((s, d) => s + d.total, 0))}</strong></p>
      {debtors.length === 0 && <p className="card text-center text-lg">Alacak yok.</p>}
      <ul className="space-y-4">
        {debtors.map((d) => <DebtCard key={d.vehicle.id} debtor={d} collect={collect} />)}
      </ul>
      {toast}
    </div>
  );
}

function DebtCard({ debtor, collect }: { debtor: Debtor; collect: (d: Debtor, amount: number) => Promise<unknown> }) {
  const { shopName } = useShop();
  const { vehicle, total, records } = debtor;
  const [amount, setAmount] = useState("");
  const value = Math.min(parseNumber(amount) ?? 0, total);

  return (
    <li className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PlateBadge plate={vehicle.plate} />
        <span className="text-2xl font-extrabold text-amber-300">{formatMoney(total)}</span>
      </div>
      <p className="text-xl font-extrabold">{vehicle.customerName}</p>
      <ul className="text-slate-300">
        {records.map((r) => <li key={r.id}>{formatDate(r.serviceDate)}: {formatMoney(debtOf(r))}</li>)}
      </ul>
      <div className="flex gap-3">
        <input aria-label="Alınan tutar" className="field min-w-0" inputMode="numeric" placeholder="Alınan TL"
          value={value ? formatNumber(value) : ""} onChange={(e) => setAmount(e.target.value)} />
        <button disabled={!value} className="min-h-14 shrink-0 cursor-pointer rounded-xl bg-accent px-4 text-lg font-extrabold text-ink disabled:opacity-40"
          onClick={() => collect(debtor, value).then(() => setAmount(""))}>
          Para Al
        </button>
      </div>
      <ConfirmButton onConfirm={() => void collect(debtor, total)}>Tamamı Ödendi</ConfirmButton>
      <WhatsAppButton small href={whatsappLink(vehicle.phone, debtMessage(vehicle, total, shopName))}>Ödeme Hatırlat</WhatsAppButton>
      <a className={secondaryClass} href={`tel:${vehicle.phone.replace(/\s/g, "")}`}>Ara: {vehicle.phone}</a>
    </li>
  );
}
