import { getSql } from "@/lib/db";
import {
  addToSoonestBatch,
  availableQuantity,
  isIsoDate,
  kolkataToday,
  setAvailableQuantity,
  writeOffExpired,
} from "@/lib/expiry";
import {
  CATEGORIES,
  DEFAULT_SHOP,
  displayPhone,
  fallbackBatch,
  statusFromStock,
  toPublicMedicine,
  whatsappLink,
  withAvailable,
  type Category,
  type ImportRow,
  type Licence,
  type Medicine,
  type OwnerCatalog,
  type PublicCatalog,
  type PublicMedicine,
  type ShopProfile,
  type StockStatus,
} from "@/lib/pharmacy";

type ProfileRow = {
  owner_user_id: string | null;
  name: string;
  city: string;
  address: string;
  phone_display: string;
  phone_tel: string;
  hours: string;
  maps: string;
  licence_holder: string;
  pharmacist_name: string;
  pharmacist_qualification: string;
  pharmacist_registration: string;
  pharmacist_photo: string;
  interior_photo: string;
  stock_updated_on: string | null;
  sample_data: boolean;
};

type MedicineRow = {
  id: string;
  brand: string;
  generic: string;
  manufacturer: string;
  category: string;
  mrp: string | number;
  prescription: boolean;
  low_limit: number;
};

type BatchRow = {
  id: string;
  medicine_id: string;
  batch_number: string;
  expiry_date: string;
  quantity: number;
  mrp: string | number;
};

function asNumber(value: string | number): number {
  return typeof value === "number" ? value : Number(value);
}

function asCategory(value: string): Category {
  return (CATEGORIES as readonly string[]).includes(value) ? (value as Category) : "OTC";
}

async function loadShop(): Promise<{ shop: ShopProfile; stockUpdatedOn: string | null; ownerUserId: string | null }> {
  const sql = await getSql();
  const profiles = await sql<ProfileRow>`select * from pharmacy_profile where id = 'shop'`;
  const licences = await sql<Licence & { sort_order: number }>`select id, form, number, sort_order from pharmacy_licences order by sort_order, form`;
  const row = profiles[0];
  if (!row) {
    return { shop: DEFAULT_SHOP, stockUpdatedOn: null, ownerUserId: null };
  }
  const shop: ShopProfile = {
    name: row.name,
    city: row.city,
    address: row.address,
    phoneDisplay: row.phone_display,
    phoneTel: row.phone_tel,
    hours: row.hours,
    maps: row.maps,
    whatsapp: whatsappLink(row.phone_tel, row.name),
    licenceHolder: row.licence_holder,
    licences: licences.map((item) => ({ id: item.id, form: item.form, number: item.number })),
    pharmacist: {
      name: row.pharmacist_name,
      qualification: row.pharmacist_qualification,
      registration: row.pharmacist_registration,
      photo: row.pharmacist_photo,
    },
    interior: row.interior_photo,
    sampleData: Boolean(row.sample_data),
  };
  const updated = row.stock_updated_on ? String(row.stock_updated_on).slice(0, 10) : null;
  return { shop, stockUpdatedOn: updated, ownerUserId: row.owner_user_id };
}

async function loadMedicines(): Promise<Medicine[]> {
  const sql = await getSql();
  const medicineRows = await sql<MedicineRow>`select id, brand, generic, manufacturer, category, mrp, prescription, low_limit from medicines order by brand`;
  const batchRows = await sql<BatchRow>`select id, medicine_id, batch_number, expiry_date, quantity, mrp from batches`;
  const today = kolkataToday();
  return medicineRows.map((row) =>
    withAvailable(
      {
        id: row.id,
        brand: row.brand,
        generic: row.generic,
        manufacturer: row.manufacturer,
        category: asCategory(row.category),
        mrp: asNumber(row.mrp),
        prescription: Boolean(row.prescription),
        quantity: 0,
        lowLimit: Number(row.low_limit),
        batches: batchRows
          .filter((batch) => batch.medicine_id === row.id)
          .map((batch) => ({
            id: batch.id,
            batchNumber: batch.batch_number,
            expiryDate: batch.expiry_date,
            quantity: Number(batch.quantity),
            mrp: asNumber(batch.mrp),
          })),
      },
      today,
    ),
  );
}

export async function readPublicCatalog(): Promise<PublicCatalog> {
  const [{ shop, stockUpdatedOn, ownerUserId }, medicines] = await Promise.all([loadShop(), loadMedicines()]);
  const today = kolkataToday();
  return {
    shop,
    medicines: medicines.map((item) => toPublicMedicine(item, today)),
    stockUpdatedOn,
    hasOwner: Boolean(ownerUserId),
  };
}

export async function readOwnerCatalog(userId: string): Promise<OwnerCatalog> {
  const [{ shop, stockUpdatedOn, ownerUserId }, medicines] = await Promise.all([loadShop(), loadMedicines()]);
  return {
    shop,
    medicines,
    stockUpdatedOn,
    isOwner: ownerUserId === userId,
  };
}

export async function ownerExists(): Promise<boolean> {
  const sql = await getSql();
  const rows = await sql<{ owner_user_id: string | null }>`select owner_user_id from pharmacy_profile where id = 'shop'`;
  return Boolean(rows[0]?.owner_user_id);
}

export async function claimShopOwner(userId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const sql = await getSql();
  const rows = await sql<{ owner_user_id: string | null }>`select owner_user_id from pharmacy_profile where id = 'shop'`;
  const current = rows[0]?.owner_user_id ?? null;
  if (!current) {
    await sql`update pharmacy_profile set owner_user_id = ${userId} where id = 'shop' and owner_user_id is null`;
    const again = await sql<{ owner_user_id: string | null }>`select owner_user_id from pharmacy_profile where id = 'shop'`;
    if (again[0]?.owner_user_id === userId) return { ok: true };
    return { ok: false, error: "This shop already has an owner." };
  }
  if (current !== userId) return { ok: false, error: "This shop already has an owner." };
  return { ok: true };
}

async function requireOwner(userId: string): Promise<void> {
  const sql = await getSql();
  const rows = await sql<{ owner_user_id: string | null }>`select owner_user_id from pharmacy_profile where id = 'shop'`;
  if (rows[0]?.owner_user_id !== userId) {
    const error = new Error("Unauthorized");
    (error as Error & { status: number }).status = 401;
    throw error;
  }
}

async function stampStock(): Promise<void> {
  const sql = await getSql();
  const today = kolkataToday();
  await sql`update pharmacy_profile set stock_updated_on = ${today}::date where id = 'shop'`;
}

async function replaceBatches(medicineId: string, batches: Medicine["batches"]): Promise<void> {
  const sql = await getSql();
  await sql`delete from batches where medicine_id = ${medicineId}`;
  for (const batch of batches) {
    await sql`insert into batches (id, medicine_id, batch_number, expiry_date, quantity, mrp)
      values (${batch.id}, ${medicineId}, ${batch.batchNumber}, ${batch.expiryDate}::date, ${batch.quantity}, ${batch.mrp})`;
  }
}

async function loadOne(medicineId: string): Promise<Medicine | null> {
  const medicines = await loadMedicines();
  return medicines.find((item) => item.id === medicineId) ?? null;
}

export async function saveMedicineRecord(
  userId: string,
  input: {
    id?: string;
    brand: string;
    generic: string;
    manufacturer: string;
    category: string;
    mrp: number;
    prescription: boolean;
    lowLimit: number;
  },
): Promise<OwnerCatalog> {
  await requireOwner(userId);
  const brand = input.brand.trim();
  if (!brand) throw new Error("Add a brand name.");
  if (!Number.isFinite(input.mrp) || input.mrp < 0) throw new Error("MRP must be zero or more.");
  const sql = await getSql();
  const id = input.id?.trim() || `${brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24) || "medicine"}-${Date.now().toString(36)}`;
  const category = asCategory(input.category);
  const lowLimit = Math.max(0, Math.round(input.lowLimit));
  const existing = await sql<{ id: string }>`select id from medicines where id = ${id}`;
  if (existing[0]) {
    await sql`update medicines set brand = ${brand}, generic = ${input.generic.trim()}, manufacturer = ${input.manufacturer.trim()},
      category = ${category}, mrp = ${input.mrp}, prescription = ${input.prescription}, low_limit = ${lowLimit} where id = ${id}`;
  } else {
    await sql`insert into medicines (id, brand, generic, manufacturer, category, mrp, prescription, low_limit)
      values (${id}, ${brand}, ${input.generic.trim()}, ${input.manufacturer.trim()}, ${category}, ${input.mrp}, ${input.prescription}, ${lowLimit})`;
  }
  return readOwnerCatalog(userId);
}

export async function deleteMedicineRecord(userId: string, medicineId: string): Promise<OwnerCatalog> {
  await requireOwner(userId);
  const sql = await getSql();
  await sql`delete from medicines where id = ${medicineId}`;
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function setMedicineStatus(userId: string, medicineId: string, status: StockStatus): Promise<OwnerCatalog | { error: string }> {
  await requireOwner(userId);
  const medicine = await loadOne(medicineId);
  if (!medicine) return { error: "That medicine is not on the list." };
  const today = kolkataToday();
  const expiredOnly = medicine.quantity <= 0 && medicine.batches.some((batch) => batch.quantity > 0);
  if (status !== "out" && expiredOnly) {
    return { error: "Only expired packs remain. Write them off or add a new batch before marking this in stock." };
  }
  let nextQty = medicine.quantity;
  if (status === "out") nextQty = 0;
  if (status === "low") nextQty = Math.max(1, medicine.lowLimit);
  if (status === "in") nextQty = Math.max(medicine.lowLimit + 1, medicine.quantity || medicine.lowLimit + 1);
  const batches = setAvailableQuantity(medicine.batches, nextQty, today, fallbackBatch(medicine));
  await replaceBatches(medicineId, batches);
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function saveBatchQuantities(
  userId: string,
  updates: { medicineId: string; batchId: string; quantity: number }[],
): Promise<OwnerCatalog> {
  await requireOwner(userId);
  const sql = await getSql();
  for (const update of updates) {
    const quantity = Math.max(0, Math.round(update.quantity));
    await sql`update batches set quantity = ${quantity} where id = ${update.batchId} and medicine_id = ${update.medicineId}`;
  }
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function saveBatchDates(userId: string, updates: { medicineId: string; batchId: string; expiryDate: string }[]): Promise<OwnerCatalog | { error: string }> {
  await requireOwner(userId);
  for (const update of updates) {
    if (!isIsoDate(update.expiryDate)) return { error: "Use a real date, like 2027-03-31." };
  }
  const sql = await getSql();
  for (const update of updates) {
    await sql`update batches set expiry_date = ${update.expiryDate}::date where id = ${update.batchId} and medicine_id = ${update.medicineId}`;
  }
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function addMedicineBatch(
  userId: string,
  input: { medicineId: string; batchNumber: string; expiryDate: string; quantity: number; mrp: number },
): Promise<OwnerCatalog | { error: string }> {
  await requireOwner(userId);
  const batchNumber = input.batchNumber.trim();
  if (!batchNumber) return { error: "Add a batch number." };
  if (!isIsoDate(input.expiryDate)) return { error: "Use a real expiry date." };
  if (!Number.isFinite(input.quantity) || input.quantity < 0) return { error: "Quantity must be zero or more." };
  const sql = await getSql();
  const id = `${input.medicineId}-${Date.now().toString(36)}`;
  await sql`insert into batches (id, medicine_id, batch_number, expiry_date, quantity, mrp)
    values (${id}, ${input.medicineId}, ${batchNumber}, ${input.expiryDate}::date, ${Math.round(input.quantity)}, ${input.mrp})`;
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function writeOffExpiredBatches(userId: string, medicineId?: string): Promise<OwnerCatalog> {
  await requireOwner(userId);
  const medicines = await loadMedicines();
  const today = kolkataToday();
  for (const medicine of medicines) {
    if (medicineId && medicine.id !== medicineId) continue;
    await replaceBatches(medicine.id, writeOffExpired(medicine.batches, today));
  }
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function applyOwnerStockChange(
  userId: string,
  input: { medicineId: string; amount: number; mode: "add" | "set" },
): Promise<OwnerCatalog> {
  await requireOwner(userId);
  const medicine = await loadOne(input.medicineId);
  if (!medicine) throw new Error("That medicine is not on the list.");
  const today = kolkataToday();
  const batches =
    input.mode === "set"
      ? setAvailableQuantity(medicine.batches, input.amount, today, fallbackBatch(medicine))
      : addToSoonestBatch(medicine.batches, input.amount, today, fallbackBatch(medicine));
  await replaceBatches(medicine.id, batches);
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function confirmImport(userId: string, rows: ImportRow[]): Promise<OwnerCatalog | { error: string }> {
  await requireOwner(userId);
  if (!rows.length) return { error: "Nothing to save." };
  const sql = await getSql();
  const existing = await loadMedicines();
  for (const row of rows) {
    const brand = row.brand.trim();
    if (!brand) return { error: "Every row needs a brand name." };
    if (!isIsoDate(row.expiryDate)) return { error: `Check the expiry date for ${brand}.` };
    const match = existing.find((item) => item.brand.toLowerCase() === brand.toLowerCase());
    const id = match?.id ?? `${brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24) || "medicine"}-${Date.now().toString(36)}`;
    const category = asCategory(row.category);
    if (match) {
      await sql`update medicines set generic = ${row.generic.trim()}, manufacturer = ${row.manufacturer.trim()}, category = ${category},
        mrp = ${row.mrp}, prescription = ${row.prescription}, low_limit = ${Math.max(0, Math.round(row.lowLimit))} where id = ${id}`;
    } else {
      await sql`insert into medicines (id, brand, generic, manufacturer, category, mrp, prescription, low_limit)
        values (${id}, ${brand}, ${row.generic.trim()}, ${row.manufacturer.trim()}, ${category}, ${row.mrp}, ${row.prescription}, ${Math.max(0, Math.round(row.lowLimit))})`;
      existing.push({
        id,
        brand,
        generic: row.generic,
        manufacturer: row.manufacturer,
        category,
        mrp: row.mrp,
        prescription: row.prescription,
        quantity: 0,
        lowLimit: row.lowLimit,
        batches: [],
      });
    }
    const batchId = `${id}-${row.batchNumber.trim() || "batch"}-${row.expiryDate}`.slice(0, 80);
    await sql`insert into batches (id, medicine_id, batch_number, expiry_date, quantity, mrp)
      values (${batchId}, ${id}, ${row.batchNumber.trim() || "IMPORT"}, ${row.expiryDate}::date, ${Math.max(0, Math.round(row.quantity))}, ${row.mrp})
      on conflict (id) do update set quantity = excluded.quantity, expiry_date = excluded.expiry_date, mrp = excluded.mrp`;
  }
  await stampStock();
  return readOwnerCatalog(userId);
}

export async function saveShopProfile(
  userId: string,
  input: {
    name: string;
    city: string;
    address: string;
    phone: string;
    hours: string;
    maps: string;
    licenceHolder: string;
    licences: { form: string; number: string }[];
    pharmacistName: string;
    pharmacistQualification: string;
    pharmacistRegistration: string;
    pharmacistPhoto?: string;
    interiorPhoto?: string;
  },
): Promise<OwnerCatalog> {
  await requireOwner(userId);
  const sql = await getSql();
  const phoneTel = input.phone.trim().startsWith("+") ? `+${input.phone.replace(/\D/g, "")}` : `+91${input.phone.replace(/\D/g, "").slice(-10)}`;
  const phoneDisplay = displayPhone(phoneTel);
  await sql`update pharmacy_profile set
    name = ${input.name.trim()},
    city = ${input.city.trim()},
    address = ${input.address.trim()},
    phone_display = ${phoneDisplay},
    phone_tel = ${phoneTel},
    hours = ${input.hours.trim()},
    maps = ${input.maps.trim()},
    licence_holder = ${input.licenceHolder.trim()},
    pharmacist_name = ${input.pharmacistName.trim()},
    pharmacist_qualification = ${input.pharmacistQualification.trim()},
    pharmacist_registration = ${input.pharmacistRegistration.trim()},
    sample_data = false
    where id = 'shop'`;
  if (input.pharmacistPhoto) {
    await sql`update pharmacy_profile set pharmacist_photo = ${input.pharmacistPhoto} where id = 'shop'`;
  }
  if (input.interiorPhoto) {
    await sql`update pharmacy_profile set interior_photo = ${input.interiorPhoto} where id = 'shop'`;
  }
  await sql`delete from pharmacy_licences`;
  let order = 1;
  for (const licence of input.licences) {
    const form = licence.form.trim();
    const number = licence.number.trim();
    if (!form || !number) continue;
    const id = `lic-${order}-${Date.now().toString(36)}`;
    await sql`insert into pharmacy_licences (id, form, number, sort_order) values (${id}, ${form}, ${number}, ${order})`;
    order += 1;
  }
  return readOwnerCatalog(userId);
}

export type { ImportRow, OwnerCatalog, PublicCatalog };
