/** "06abc123" -> "06 ABC 123". Hiçbir karakter sessizce atılmaz; hatalı plaka doğrulamada yakalanır. */
export function formatPlate(input: string): string {
  const raw = input
    .toUpperCase()
    .replace(/İ/g, "I")
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);
  const [, ...parts] = raw.match(/^(\d{0,2})([A-Z]*)(\d*)(.*)$/) ?? [];
  return parts.filter(Boolean).join(" ");
}

/** İl kodu + 1 harf/4-5 rakam, 2 harf/3-4 rakam veya 3 harf/2-3 rakam */
export function isValidPlate(plate: string): boolean {
  return /^(0[1-9]|[1-7]\d|8[01]) ([A-Z] \d{4,5}|[A-Z]{2} \d{3,4}|[A-Z]{3} \d{2,3})$/.test(plate);
}

/** Her türlü yazımı "05XX XXX XX XX" biçimine getirir. */
export function formatPhone(input: string): string {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("90")) d = d.slice(2);
  if (d && !d.startsWith("0")) d = `0${d}`;
  d = d.slice(0, 11);
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)]
    .filter(Boolean)
    .join(" ");
}

export function isValidPhone(phone: string): boolean {
  return /^05\d{9}$/.test(phone.replace(/\s/g, ""));
}

/** Yalnızca rakamları alır; boşsa null. */
export function parseNumber(input: string): number | null {
  const digits = input.replace(/\D/g, "").slice(0, 9);
  return digits ? Number(digits) : null;
}

export const formatNumber = (n: number) => n.toLocaleString("tr-TR");
export const formatMoney = (n: number) => `${formatNumber(n)} TL`;

/** Yerel saate göre YYYY-MM-DD */
export function toDateKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function parseDate(value: string): Date {
  // Saatsiz tarihleri UTC değil yerel gün olarak yorumla.
  return new Date(value.length === 10 ? `${value}T00:00:00` : value);
}

export function addMonths(from: Date, months: number): Date {
  const result = new Date(from.getFullYear(), from.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(from.getDate(), lastDay));
  return result;
}

export function daysUntil(dateKey: string, today = new Date()): number {
  const start = parseDate(toDateKey(today)).getTime();
  return Math.round((parseDate(dateKey).getTime() - start) / 86_400_000);
}

export function formatDate(value: string): string {
  return parseDate(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function newId(): string {
  // randomUUID yalnızca güvenli bağlantıda (HTTPS/localhost) vardır.
  if (crypto.randomUUID) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16),
  );
}

/** "8 ay önce", "3 hafta önce" gibi kısa süre etiketi */
export function ago(iso: string, now = new Date()): string {
  const days = Math.floor((now.getTime() - Date.parse(iso)) / 86_400_000);
  if (days < 1) return "bugün";
  if (days < 14) return `${days} gün önce`;
  if (days < 60) return `${Math.floor(days / 7)} hafta önce`;
  if (days < 365) return `${Math.round(days / 30)} ay önce`;
  const years = Math.floor(days / 365);
  const months = Math.round((days - years * 365) / 30);
  return `${years} yıl${months ? ` ${months} ay` : ""} önce`;
}
