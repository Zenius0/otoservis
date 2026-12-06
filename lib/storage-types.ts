import type { NewService, RecordInfo, ShopData, VehicleInfo } from "./types";

export type RecordPatch = Partial<RecordInfo & { reminderSentAt: string | null }>;
export type VehiclePatch = Partial<VehicleInfo & { noMessages: boolean }>;

export interface Storage {
  mode: "demo" | "supabase";
  load(): Promise<ShopData & { pending: number; offline: boolean; syncError: string | null }>;
  /** queued: internet yok, telefonda bekliyor */
  saveService(input: NewService): Promise<{ queued: boolean }>;
  updateRecord(id: string, patch: RecordPatch): Promise<void>;
  deleteRecord(id: string): Promise<void>;
  updateVehicle(id: string, patch: VehiclePatch): Promise<void>;
  deleteVehicle(id: string): Promise<void>;
  saveCustomServices(list: string[]): Promise<void>;
  addPhoto(id: string, blob: Blob): Promise<void>;
  photoUrl(id: string): Promise<string | null>;
}
