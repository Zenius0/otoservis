import { toDateKey } from "./format";
import { storage } from "./storage";

/** Dükkan sahibi için tüm kayıtların bir kopyası (fotoğraflar hariç). KVKK erişim/taşınabilirlik talepleri için de kullanılır. */
export async function downloadData() {
  const { vehicles, records } = await storage.load();
  const json = JSON.stringify({ exportedAt: new Date().toISOString(), vehicles, records }, null, 2);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  link.download = `ustatakip-kayitlar-${toDateKey(new Date())}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
