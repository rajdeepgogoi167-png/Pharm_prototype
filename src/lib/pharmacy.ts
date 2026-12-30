import {
  availableQuantity,
  expiredQuantity,
  kolkataToday,
  nearestSellableExpiry,
  soonQuantity,
  sortBatches,
  type Batch,
} from "./expiry.ts";

export type { Batch };
export {
  EXPIRING_SOON_DAYS,
  availableQuantity,
  batchLife,
  expiredQuantity,
  formatExpiry,
  kolkataToday,
  nearestSellableExpiry,
  soonQuantity,
} from "./expiry.ts";

export const CATEGORIES = ["Ayurvedic", "Prescription", "OTC", "Baby Care", "Wellness"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Medicine = {
  id: string;
  brand: string;
  generic: string;
  manufacturer: string;
  category: Category;
  mrp: number;
  prescription: boolean;
  quantity: number;
  lowLimit: number;
  batches: Batch[];
};

export type PublicMedicine = {
  id: string;
  brand: string;
  generic: string;
  manufacturer: string;
  category: Category;
  mrp: number;
  prescription: boolean;
  status: StockStatus;
};

export type Licence = {
  id: string;
  form: string;
  number: string;
};

export type ShopProfile = {
  name: string;
  city: string;
  address: string;
  phoneDisplay: string;
  phoneTel: string;
  hours: string;
  maps: string;
  whatsapp: string;
  licenceHolder: string;
  licences: Licence[];
  pharmacist: {
    name: string;
    qualification: string;
    registration: string;
    photo: string;
  };
  interior: string;
  sampleData: boolean;
};

export type StockStatus = "in" | "low" | "out";

export type PublicCatalog = {
  shop: ShopProfile;
  medicines: PublicMedicine[];
  stockUpdatedOn: string | null;
  hasOwner: boolean;
};

export type OwnerCatalog = {
  shop: ShopProfile;
  medicines: Medicine[];
  stockUpdatedOn: string | null;
  isOwner: boolean;
};

export type ImportRow = {
  brand: string;
  generic: string;
  manufacturer: string;
  category: string;
  mrp: number;
  prescription: boolean;
  lowLimit: number;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
};

export const DEFAULT_SHOP: ShopProfile = {
  name: "Sharma Pharmacy",
  city: "Lucknow",
  address: "14, Civil Lines, Lucknow, Uttar Pradesh 226001",
  phoneDisplay: "+91 98765 43210",
  phoneTel: "+919876543210",
  hours: "8:00 AM – 10:00 PM",
  maps: "https://maps.google.com/?q=Civil+Lines+Lucknow",
  whatsapp: "https://wa.me/919876543210?text=Hello%20Sharma%20Pharmacy%2C%20please%20check%20if%20this%20medicine%20is%20in%20stock.",
  licenceHolder: "Anil Sharma",
  licences: [
    { id: "form-20", form: "Form 20", number: "UP/LKO/20/DEMO/1842" },
    { id: "form-21", form: "Form 21", number: "UP/LKO/21/DEMO/1843" },
  ],
  pharmacist: {
    name: "Meera Sharma",
    qualification: "B.Pharm",
    registration: "UPPC-DEMO-45218",
    photo: "/brand/pharmacist.jpg",
  },
  interior: "/brand/interior.jpg",
  sampleData: true,
};

export function whatsappLink(phoneTel: string, shopName: string): string {
  const digits = phoneTel.replace(/\D/g, "");
  const text = encodeURIComponent(`Hello ${shopName}, please check if this medicine is in stock.`);
  return `https://wa.me/${digits}?text=${text}`;
}

export function withAvailable(medicine: Medicine, today = kolkataToday()): Medicine {
  const batches = sortBatches(medicine.batches);
  return { ...medicine, batches, quantity: availableQuantity({ ...medicine, batches }, today) };
}

export function stockStatus(m: Pick<Medicine, "quantity" | "lowLimit"> | PublicMedicine): StockStatus {
  if ("status" in m && m.status) return m.status;
  const quantity = "quantity" in m ? m.quantity : 0;
  const lowLimit = "lowLimit" in m ? m.lowLimit : 0;
  if (quantity <= 0) return "out";
  if (quantity <= lowLimit) return "low";
  return "in";
}

export function statusFromStock(quantity: number, lowLimit: number): StockStatus {
  if (quantity <= 0) return "out";
  if (quantity <= lowLimit) return "low";
  return "in";
}

export function statusLabel(s: StockStatus): string {
  if (s === "in") return "In stock";
  if (s === "low") return "Low stock";
  return "Out of stock";
}

export function formatUpdatedOn(isoDate: string | null): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function toPublicMedicine(medicine: Medicine, today = kolkataToday()): PublicMedicine {
  const quantity = availableQuantity(medicine, today);
  return {
    id: medicine.id,
    brand: medicine.brand,
    generic: medicine.generic,
    manufacturer: medicine.manufacturer,
    category: medicine.category,
    mrp: medicine.mrp,
    prescription: medicine.prescription,
    status: statusFromStock(quantity, medicine.lowLimit),
  };
}

export function findMedicine(medicines: Medicine[], phrase: string): Medicine | undefined {
  const q = phrase.toLowerCase().replace(/[^a-z0-9\s.]/g, " ").replace(/\s+/g, " ").trim();
  if (!q) return undefined;
  const scored = medicines
    .map((m) => {
      const brand = m.brand.toLowerCase();
      const generic = m.generic.toLowerCase();
      let score = 0;
      if (q.includes(brand) || brand.includes(q)) score += 5;
      if (q.includes(generic) || generic.includes(q)) score += 3;
      for (const word of q.split(" ")) {
        if (word.length < 3 || /^\d/.test(word)) continue;
        if (brand.includes(word)) score += 2;
        if (generic.includes(word)) score += 1;
      }
      return { m, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored[0]?.m;
}

export function parseStockLine(text: string, medicines: Medicine[]): { medicine: Medicine; amount: number; mode: "add" | "set" } | { error: string } {
  const raw = text.trim();
  const setMatch = raw.match(/^(?:set\s+)?(.+?)\s+(?:to|=)\s+(\d+)\s*$/i);
  if (setMatch?.[1] && setMatch[2]) {
    const medicine = findMedicine(medicines, setMatch[1]);
    if (!medicine) return { error: "I couldn’t match that medicine. Try the brand name, like “Crocin 40”." };
    return { medicine, amount: Number(setMatch[2]), mode: "set" };
  }
  const nums = [...raw.matchAll(/\d+/g)].map((m) => Number(m[0]));
  const amount = nums.length ? nums[nums.length - 1] : undefined;
  if (amount === undefined || amount > 100000) return { error: "Add a quantity, for example “Crocin 100” or “set Dolo to 30”." };
  const withoutLast = raw.replace(new RegExp(`${amount}(?!.*${amount})`), " ");
  const medicine = findMedicine(medicines, withoutLast);
  if (!medicine) return { error: "I couldn’t match that medicine. Try the brand name plus a number." };
  return { medicine, amount, mode: "add" };
}

export function expiryAlerts(medicines: Medicine[], today = kolkataToday()) {
  const expired = medicines.flatMap((medicine) =>
    medicine.batches
      .filter((item) => item.quantity > 0 && expiredQuantity({ lowLimit: 0, batches: [item] }, today) > 0)
      .map((item) => ({ medicine, batch: item })),
  );
  const soon = medicines.flatMap((medicine) =>
    medicine.batches
      .filter((item) => item.quantity > 0 && soonQuantity({ lowLimit: 0, batches: [item] }, today) > 0)
      .map((item) => ({ medicine, batch: item })),
  );
  return { expired, soon };
}

export function fallbackBatch(medicine: Pick<Medicine, "id" | "mrp">): Batch {
  return {
    id: `${medicine.id}-${Date.now()}`,
    batchNumber: `NEW-${medicine.id.toUpperCase()}`,
    expiryDate: addDays(kolkataToday(), 365),
    quantity: 0,
    mrp: medicine.mrp,
  };
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const next = new Date(Date.UTC(year!, month! - 1, day! + days));
  return next.toISOString().slice(0, 10);
}

export function slugId(brand: string): string {
  const base = brand
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
  return `${base || "medicine"}-${Math.random().toString(36).slice(2, 7)}`;
}

export function digitsPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  return value.startsWith("+") ? `+${digits}` : `+${digits}`;
}

export function displayPhone(phoneTel: string): string {
  const digits = phoneTel.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phoneTel;
}

