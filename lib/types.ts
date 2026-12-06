export type Salutation = "Bey" | "Hanım";
export type Status = "bekliyor" | "yapiliyor" | "hazir" | "teslim";

export type VehicleInfo = {
  plate: string;
  customerName: string;
  salutation: Salutation;
  phone: string;
  brand: string;
  model: string;
  year: string;
};

export type Vehicle = VehicleInfo & {
  id: string;
  /** Müşteri hatırlatma mesajı istemiyor */
  noMessages: boolean;
};

export type RecordInfo = {
  services: string[];
  note: string;
  km: number | null;
  /** TL, tam sayı */
  price: number | null;
  paid: number;
  status: Status;
  /** YYYY-MM-DD */
  nextServiceDate: string | null;
  /** Takılan parça ve markalar (ör. "Castrol 5W-30, Mann filtre") */
  parts: string;
  /** Sonraki bakım kilometresi */
  nextKm: number | null;
  /** Fotoğraf kimlikleri */
  photos: string[];
};

export type ServiceRecord = RecordInfo & {
  id: string;
  vehicleId: string;
  /** ISO tarih-saat */
  serviceDate: string;
  reminderSentAt: string | null;
};

export type NewService = VehicleInfo & RecordInfo & { recordId: string; serviceDate: string };

export type ShopData = {
  vehicles: Vehicle[];
  records: ServiceRecord[];
  customServices: string[];
};
