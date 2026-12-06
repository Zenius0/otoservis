import { toDateKey } from "./format";
import { storage } from "./storage";
import { demoAdmin } from "./storage-demo";

const BACKUP_KEY = "ustatakip-last-backup";

/** Son yedekten bu yana gün; hiç yedek alınmadıysa Infinity. */
export function backupAgeDays(): number {
  const last = Number(window.localStorage.getItem(BACKUP_KEY));
  return last ? Math.floor((Date.now() - last) / 86_400_000) : Infinity;
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });

/** Tüm kayıtları dosya olarak indirir. Fotoğraflar yalnızca Demo Modu yedeğine eklenir. */
export async function downloadBackup() {
  const { vehicles, records, customServices } = await storage.load();
  const photos: Record<string, string> = {};
  if (storage.mode === "demo") {
    for (const id of records.flatMap((r) => r.photos)) {
      const url = await storage.photoUrl(id);
      if (!url) continue;
      photos[id] = await toDataUrl(await (await fetch(url)).blob());
      URL.revokeObjectURL(url);
    }
  }
  const file = new Blob([JSON.stringify({ vehicles, records, customServices, photos })], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  window.localStorage.setItem(BACKUP_KEY, String(Date.now()));
  link.download = `ustatakip-yedek-${toDateKey(new Date())}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function restoreBackup(file: File) {
  const { photos = {}, ...data } = JSON.parse(await file.text());
  const blobs: [string, Blob][] = [];
  for (const [id, url] of Object.entries(photos as Record<string, string>)) {
    // Yalnızca gömülü resimler kabul edilir; dış adreslere istek atılmaz.
    if (url.startsWith("data:image/")) blobs.push([id, await (await fetch(url)).blob()]);
  }
  await demoAdmin.restore(data, blobs);
}
