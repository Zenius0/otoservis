import { localPhotos } from "./photos";
import type { RecordPatch, Storage, VehiclePatch } from "./storage-types";
import { supabase } from "./supabase";
import type { NewService, Salutation, ServiceRecord, ShopData, Status, Vehicle } from "./types";

let shopId = "";
/** Giriş yapılan dükkan; çevrimdışı önbellek ve kuyruk dükkana göre ayrılır. */
export function selectShop(id: string) {
  shopId = id;
}

const cacheKey = () => `ustatakip-cache-${shopId}`;
const queueKey = () => `ustatakip-queue-${shopId}`;

function readJson<T>(key: string, fallback: T): T {
  const saved = window.localStorage.getItem(key);
  return saved ? (JSON.parse(saved) as T) : fallback;
}
const writeJson = (key: string, value: unknown) => window.localStorage.setItem(key, JSON.stringify(value));

class OfflineError extends Error {
  constructor() {
    super("İnternet bağlantısı yok");
  }
}

/** Supabase ağ hatasını status 0 ile bildirir. */
function check({ error, status }: { error: { message: string } | null; status?: number }) {
  if (!error) return;
  if (status === 0 || !navigator.onLine) throw new OfflineError();
  throw new Error(error.message);
}

type VehicleRow = {
  id: string; plate: string; customer_name: string; salutation: Salutation; phone: string;
  brand: string; model: string; year: string; no_messages: boolean;
};
type RecordRow = {
  id: string; vehicle_id: string; services: string[]; note: string; service_date: string;
  next_service_date: string | null; reminder_sent_at: string | null; km: number | null;
  price: number | null; paid: number; status: Status; photos: string[];
  parts: string; next_km: number | null;
};

const PAGE_SIZE = 1000;

/** Supabase tek istekte sınırlı satır döndürür; tamamını sayfa sayfa çeker. */
async function fetchAll<T>(table: "vehicles" | "service_records"): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const response = await supabase!.from(table).select("*").eq("shop_id", shopId).order("id").range(from, from + PAGE_SIZE - 1);
    check(response);
    rows.push(...(response.data as T[]));
    if (response.data!.length < PAGE_SIZE) return rows;
  }
}

async function fetchData(): Promise<ShopData> {
  const [vehicleRows, recordRows, shop] = await Promise.all([
    fetchAll<VehicleRow>("vehicles"),
    fetchAll<RecordRow>("service_records"),
    supabase!.from("shops").select("custom_services").eq("id", shopId).single(),
  ]);
  check(shop);
  return {
    customServices: shop.data!.custom_services,
    vehicles: vehicleRows.map((v): Vehicle => ({
      id: v.id, plate: v.plate, customerName: v.customer_name, salutation: v.salutation, phone: v.phone,
      brand: v.brand, model: v.model, year: v.year, noMessages: v.no_messages,
    })),
    records: recordRows.map((r): ServiceRecord => ({
      id: r.id, vehicleId: r.vehicle_id, services: r.services, note: r.note, serviceDate: r.service_date,
      nextServiceDate: r.next_service_date, reminderSentAt: r.reminder_sent_at, km: r.km,
      price: r.price, paid: r.paid, status: r.status, photos: r.photos,
      parts: r.parts, nextKm: r.next_km,
    })),
  };
}

async function uploadPhoto(id: string) {
  const blob = await localPhotos.get(id);
  if (!blob) return;
  const { error } = await supabase!.storage.from("photos").upload(`${shopId}/${id}.jpg`, blob, { contentType: "image/jpeg" });
  // Yarım kalan bir denemede yüklenmişse sorun değil.
  if (error && !/exists|duplicate/i.test(error.message)) {
    if (!navigator.onLine || /fetch|network|load failed/i.test(error.message)) throw new OfflineError();
    throw new Error(error.message);
  }
  await localPhotos.remove(id);
}

async function send(input: NewService) {
  for (const id of input.photos) await uploadPhoto(id);
  check(await supabase!.rpc("save_service", { p: input }));
}

let flushing: Promise<Map<string, Error>> | null = null;

const unqueue = (recordId: string) =>
  writeJson(queueKey(), readJson<NewService[]>(queueKey(), []).filter((q) => q.recordId !== recordId));

/**
 * Bekleyen kayıtları sırayla gönderir; sunucunun reddettikleri diğerlerini engellemez.
 * Kayıt kimliği sabit olduğu için tekrar deneme çift kayıt açmaz.
 */
function flush() {
  flushing ??= (async () => {
    const rejected = new Map<string, Error>();
    for (const item of readJson<NewService[]>(queueKey(), [])) {
      try {
        await send(item);
        unqueue(item.recordId);
      } catch (e) {
        if (e instanceof OfflineError) throw e;
        rejected.set(item.recordId, e as Error);
      }
    }
    return rejected;
  })().finally(() => (flushing = null));
  return flushing;
}

/** İnternet yokken bekleyen kayıtlar listelerde de görünsün. */
function withPending(data: ShopData, queue: NewService[]): ShopData {
  const vehicles = [...data.vehicles];
  const records = [...data.records];
  for (const { recordId, serviceDate, plate, customerName, salutation, phone, brand, model, year, ...rest } of queue) {
    if (records.some((r) => r.id === recordId)) continue;
    let vehicle = vehicles.find((v) => v.plate === plate);
    if (!vehicle) {
      vehicle = { id: `bekleyen-${plate}`, plate, customerName, salutation, phone, brand, model, year, noMessages: false };
      vehicles.push(vehicle);
    }
    records.push({ ...rest, id: recordId, vehicleId: vehicle.id, serviceDate, reminderSentAt: null });
  }
  return { ...data, vehicles, records };
}

/** Yalnızca verilen alanları sütun adlarına çevirir. */
function toColumns(patch: RecordPatch & VehiclePatch) {
  const names: Record<string, string> = {
    customerName: "customer_name", noMessages: "no_messages",
    nextServiceDate: "next_service_date", nextKm: "next_km", reminderSentAt: "reminder_sent_at",
  };
  return Object.fromEntries(Object.entries(patch).map(([k, v]) => [names[k] ?? k, v]));
}

/** .single(): yetki yoksa veya kayıt silinmişse sessizce geçmek yerine hata verir. */
async function updateRow(table: string, id: string, patch: object) {
  check(await supabase!.from(table).update(toColumns(patch)).eq("id", id).select("id").single());
}

async function deleteRow(table: string, id: string) {
  check(await supabase!.from(table).delete().eq("id", id).select("id").single());
}

async function removePhotos(ids: string[]) {
  if (ids.length) await supabase!.storage.from("photos").remove(ids.map((id) => `${shopId}/${id}.jpg`));
}

async function photosOf(column: "id" | "vehicle_id", value: string) {
  const response = await supabase!.from("service_records").select("photos").eq(column, value);
  check(response);
  return response.data!.flatMap((r) => r.photos as string[]);
}

/** Saklama süresi dolan kayıtlar (yalnızca dükkan sahibi için çalışır); oturum başına bir kez. */
let purgedShop = "";
async function purgeExpired() {
  if (purgedShop === shopId) return;
  purgedShop = shopId;
  const { data, error } = await supabase!.rpc("purge_expired");
  if (!error && Array.isArray(data) && data.length) await removePhotos(data as string[]);
}

export const supabaseStorage: Storage = {
  mode: "supabase",
  async load() {
    let offline = false;
    let syncError: string | null = null;
    try {
      syncError = [...(await flush()).values()][0]?.message ?? null;
    } catch (e) {
      if (!(e instanceof OfflineError)) throw e;
      offline = true;
    }
    let data: ShopData;
    try {
      if (!offline) await purgeExpired().catch(() => {});
      data = await fetchData();
      writeJson(cacheKey(), data);
      offline = false;
    } catch (e) {
      const cached = readJson<ShopData | null>(cacheKey(), null);
      if (!(e instanceof OfflineError) || !cached) throw e;
      data = cached;
      offline = true;
    }
    const queue = readJson<NewService[]>(queueKey(), []);
    return { ...withPending(data, queue), pending: queue.length, offline, syncError };
  },
  async saveService(input) {
    writeJson(queueKey(), [...readJson<NewService[]>(queueKey(), []), input]);
    try {
      let rejected = await flush();
      // Devam eden bir gönderim bu kaydı kaçırdıysa bir tur daha.
      if (!rejected.has(input.recordId) && readJson<NewService[]>(queueKey(), []).some((q) => q.recordId === input.recordId)) {
        rejected = await flush();
      }
      const error = rejected.get(input.recordId);
      if (!error) return { queued: false };
      // Sunucu bu kaydı reddettiyse kuyrukta bırakma; usta düzeltip yeniden kaydeder.
      unqueue(input.recordId);
      throw error;
    } catch (e) {
      if (e instanceof OfflineError) return { queued: true };
      throw e;
    }
  },
  updateRecord: (id, patch) => updateRow("service_records", id, patch),
  updateVehicle: (id, patch) => updateRow("vehicles", id, patch),
  async deleteRecord(id) {
    const photos = await photosOf("id", id);
    await deleteRow("service_records", id);
    await removePhotos(photos);
  },
  async deleteVehicle(id) {
    const photos = await photosOf("vehicle_id", id);
    await deleteRow("vehicles", id);
    await removePhotos(photos);
  },
  async saveCustomServices(list) {
    check(await supabase!.from("shops").update({ custom_services: list }).eq("id", shopId).select("id").single());
  },
  async addPhoto(id, blob) {
    await localPhotos.put(id, blob);
    try {
      await uploadPhoto(id);
    } catch (e) {
      if (!(e instanceof OfflineError)) throw e;
    }
  },
  async photoUrl(id) {
    const blob = await localPhotos.get(id);
    if (blob) return URL.createObjectURL(blob);
    const { data } = await supabase!.storage.from("photos").createSignedUrl(`${shopId}/${id}.jpg`, 3600);
    return data?.signedUrl ?? null;
  },
};
