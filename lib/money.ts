import type { ServiceRecord, ShopData, Vehicle } from "./types";

export const debtOf = (r: ServiceRecord) => Math.max((r.price ?? 0) - r.paid, 0);

export type Debtor = { vehicle: Vehicle; total: number; records: ServiceRecord[] };

export function getDebtors({ vehicles, records }: ShopData): Debtor[] {
  return vehicles
    .map((vehicle) => {
      const open = records
        .filter((r) => r.vehicleId === vehicle.id && debtOf(r) > 0)
        .sort((a, b) => Date.parse(a.serviceDate) - Date.parse(b.serviceDate));
      return { vehicle, records: open, total: open.reduce((sum, r) => sum + debtOf(r), 0) };
    })
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** Alınan parayı en eski borçtan başlayarak dağıtır. */
export function splitPayment(records: ServiceRecord[], amount: number) {
  const updates: { id: string; paid: number }[] = [];
  for (const r of records) {
    const part = Math.min(debtOf(r), amount);
    if (part <= 0) continue;
    updates.push({ id: r.id, paid: r.paid + part });
    amount -= part;
  }
  return updates;
}
