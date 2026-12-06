import { createDemoData } from "./demo-data";
import { newId } from "./format";
import { localPhotos } from "./photos";
import type { Storage } from "./storage-types";
import type { ShopData } from "./types";

const KEY = "ustatakip-demo-v1";

function read(): ShopData {
  const saved = window.localStorage.getItem(KEY);
  if (!saved) {
    const seed = createDemoData();
    write(seed);
    return seed;
  }
  const data = JSON.parse(saved) as ShopData;
  // Eski sürümde kaydedilen verilere yeni alanların varsayılanlarını ekle.
  return {
    customServices: data.customServices ?? [],
    vehicles: data.vehicles.map((v) => ({ ...{ salutation: "Bey" as const, brand: "", model: "", year: "", noMessages: false }, ...v })),
    records: data.records.map((r) => ({ ...{ km: null, price: null, paid: 0, status: "teslim" as const, photos: [], parts: "", nextKm: null }, ...r })),
  };
}

function write(data: ShopData) {
  window.localStorage.setItem(KEY, JSON.stringify(data));
}

function change(edit: (data: ShopData) => void) {
  const data = read();
  edit(data);
  write(data);
}

function find<T extends { id: string }>(list: T[], id: string): T {
  const item = list.find((x) => x.id === id);
  if (!item) throw new Error("Kayıt bulunamadı");
  return item;
}

const removePhotos = (ids: string[]) => Promise.all(ids.map((id) => localPhotos.remove(id).catch(() => {})));

export const demoStorage: Storage = {
  mode: "demo",
  async load() {
    return { ...read(), pending: 0, offline: false, syncError: null };
  },
  async saveService(input) {
    const { recordId, serviceDate, plate, customerName, salutation, phone, brand, model, year, ...record } = input;
    const info = { plate, customerName, salutation, phone, brand, model, year };
    change((data) => {
      let vehicle = data.vehicles.find((v) => v.plate === plate);
      if (vehicle) Object.assign(vehicle, info);
      else data.vehicles.push((vehicle = { ...info, id: newId(), noMessages: false }));
      data.records.push({ ...record, id: recordId, vehicleId: vehicle.id, serviceDate, reminderSentAt: null });
    });
    return { queued: false };
  },
  async updateRecord(id, patch) {
    change((data) => Object.assign(find(data.records, id), patch));
  },
  async deleteRecord(id) {
    let photos: string[] = [];
    change((data) => {
      photos = find(data.records, id).photos;
      data.records = data.records.filter((r) => r.id !== id);
    });
    await removePhotos(photos);
  },
  async updateVehicle(id, patch) {
    change((data) => {
      if (patch.plate && data.vehicles.some((v) => v.id !== id && v.plate === patch.plate)) {
        throw new Error("Bu plaka başka bir araçta kayıtlı");
      }
      Object.assign(find(data.vehicles, id), patch);
    });
  },
  async deleteVehicle(id) {
    let photos: string[] = [];
    change((data) => {
      photos = data.records.filter((r) => r.vehicleId === id).flatMap((r) => r.photos);
      data.records = data.records.filter((r) => r.vehicleId !== id);
      data.vehicles = data.vehicles.filter((v) => v.id !== id);
    });
    await removePhotos(photos);
  },
  async saveCustomServices(list) {
    change((data) => void (data.customServices = list));
  },
  async addPhoto(id, blob) {
    await localPhotos.put(id, blob);
  },
  async photoUrl(id) {
    const blob = await localPhotos.get(id);
    return blob ? URL.createObjectURL(blob) : null;
  },
};

/** Demo Modu'na özel veri yönetimi */
export const demoAdmin = {
  async startEmpty() {
    write({ vehicles: [], records: [], customServices: read().customServices });
    await localPhotos.clear();
  },
  async loadSamples() {
    write(createDemoData());
    await localPhotos.clear();
  },
  async restore(data: ShopData, photos: [string, Blob][]) {
    if (!Array.isArray(data?.vehicles) || !Array.isArray(data?.records)) {
      throw new Error("Bu dosya bir UstaTakip yedeği değil");
    }
    for (const [id, blob] of photos) await localPhotos.put(id, blob);
    write({ vehicles: data.vehicles, records: data.records, customServices: data.customServices ?? [] });
  },
};
