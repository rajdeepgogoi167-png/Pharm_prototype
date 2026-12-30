export const EXPIRING_SOON_DAYS = 90;

export type Batch = {
  id: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  mrp: number;
};

export type BatchLife = "ok" | "soon" | "expired";

export type Stocked = {
  lowLimit: number;
  batches: Batch[];
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return false;
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
}

export function kolkataToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function formatExpiry(iso: string): string {
  if (!isIsoDate(iso)) return iso;
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function utcDay(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!);
}

export function daysUntil(expiryDate: string, today: string): number {
  return Math.round((utcDay(expiryDate) - utcDay(today)) / 86_400_000);
}

export function batchLife(batch: Batch, today: string): BatchLife {
  if (!isIsoDate(batch.expiryDate) || daysUntil(batch.expiryDate, today) < 0) return "expired";
  if (daysUntil(batch.expiryDate, today) <= EXPIRING_SOON_DAYS) return "soon";
  return "ok";
}

export function isSellable(batch: Batch, today: string): boolean {
  return batch.quantity > 0 && batchLife(batch, today) !== "expired";
}

export function availableQuantity(item: Stocked, today: string): number {
  return item.batches.reduce((sum, batch) => (isSellable(batch, today) ? sum + batch.quantity : sum), 0);
}

export function expiredQuantity(item: Stocked, today: string): number {
  return item.batches.reduce((sum, batch) => (batch.quantity > 0 && batchLife(batch, today) === "expired" ? sum + batch.quantity : sum), 0);
}

export function soonQuantity(item: Stocked, today: string): number {
  return item.batches.reduce((sum, batch) => (batch.quantity > 0 && batchLife(batch, today) === "soon" ? sum + batch.quantity : sum), 0);
}

export function nearestSellableExpiry(item: Stocked, today: string): string | null {
  const dates = item.batches.filter((batch) => isSellable(batch, today)).map((batch) => batch.expiryDate);
  if (!dates.length) return null;
  return dates.slice().sort()[0] ?? null;
}

export function sortBatches(batches: Batch[]): Batch[] {
  return batches.slice().sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.batchNumber.localeCompare(b.batchNumber));
}

export function addToSoonestBatch(batches: Batch[], amount: number, today: string, fallback: Batch): Batch[] {
  const add = Math.max(0, Math.round(amount));
  if (!add) return batches;
  const sellable = sortBatches(batches.filter((batch) => isSellable(batch, today) || (batch.quantity === 0 && batchLife(batch, today) !== "expired")));
  const target = sellable[0];
  if (!target) return [...batches, { ...fallback, quantity: add }];
  return batches.map((batch) => (batch.id === target.id ? { ...batch, quantity: batch.quantity + add } : batch));
}

export function setAvailableQuantity(batches: Batch[], nextAvailable: number, today: string, fallback: Batch): Batch[] {
  const target = Math.max(0, Math.round(nextAvailable));
  const current = availableQuantity({ lowLimit: 0, batches }, today);
  if (target === current) return batches;
  if (target > current) return addToSoonestBatch(batches, target - current, today, fallback);

  let remaining = current - target;
  const next = batches.map((batch) => ({ ...batch }));
  for (const batch of sortBatches(next.filter((item) => isSellable(item, today)))) {
    if (remaining <= 0) break;
    const take = Math.min(batch.quantity, remaining);
    const found = next.find((item) => item.id === batch.id);
    if (!found) continue;
    found.quantity -= take;
    remaining -= take;
  }
  return next;
}

export function writeOffExpired(batches: Batch[], today: string): Batch[] {
  return batches.map((batch) => (batchLife(batch, today) === "expired" ? { ...batch, quantity: 0 } : batch));
}
