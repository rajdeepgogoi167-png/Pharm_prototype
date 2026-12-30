import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import type { ImportRow, StockStatus } from "@/lib/pharmacy";

export const getPublicCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const { readPublicCatalog } = await import("@/lib/pharmacy.server");
  return readPublicCatalog();
});

export const getOwnerSetup = createServerFn({ method: "GET" }).handler(async () => {
  const { ownerExists } = await import("@/lib/pharmacy.server");
  return { hasOwner: await ownerExists() };
});

export const claimOwner = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { claimShopOwner } = await import("@/lib/pharmacy.server");
    return claimShopOwner(context.userId);
  });

export const getOwnerCatalog = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { readOwnerCatalog } = await import("@/lib/pharmacy.server");
    return readOwnerCatalog(context.userId);
  });

export const saveMedicine = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    (input: {
      id?: string;
      brand: string;
      generic: string;
      manufacturer: string;
      category: string;
      mrp: number;
      prescription: boolean;
      lowLimit: number;
    }) => input,
  )
  .handler(async ({ context, data }) => {
    const { saveMedicineRecord } = await import("@/lib/pharmacy.server");
    return saveMedicineRecord(context.userId, data);
  });

export const deleteMedicine = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((medicineId: string) => medicineId)
  .handler(async ({ context, data }) => {
    const { deleteMedicineRecord } = await import("@/lib/pharmacy.server");
    return deleteMedicineRecord(context.userId, data);
  });

export const setStockStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { medicineId: string; status: StockStatus }) => input)
  .handler(async ({ context, data }) => {
    const { setMedicineStatus } = await import("@/lib/pharmacy.server");
    return setMedicineStatus(context.userId, data.medicineId, data.status);
  });

export const saveStockQuantities = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((updates: { medicineId: string; batchId: string; quantity: number }[]) => updates)
  .handler(async ({ context, data }) => {
    const { saveBatchQuantities } = await import("@/lib/pharmacy.server");
    return saveBatchQuantities(context.userId, data);
  });

export const saveExpiryDates = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((updates: { medicineId: string; batchId: string; expiryDate: string }[]) => updates)
  .handler(async ({ context, data }) => {
    const { saveBatchDates } = await import("@/lib/pharmacy.server");
    return saveBatchDates(context.userId, data);
  });

export const addBatch = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { medicineId: string; batchNumber: string; expiryDate: string; quantity: number; mrp: number }) => input)
  .handler(async ({ context, data }) => {
    const { addMedicineBatch } = await import("@/lib/pharmacy.server");
    return addMedicineBatch(context.userId, data);
  });

export const writeOffExpired = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((medicineId: string | null) => medicineId)
  .handler(async ({ context, data }) => {
    const { writeOffExpiredBatches } = await import("@/lib/pharmacy.server");
    return writeOffExpiredBatches(context.userId, data ?? undefined);
  });

export const applyStockChange = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { medicineId: string; amount: number; mode: "add" | "set" }) => input)
  .handler(async ({ context, data }) => {
    const { applyOwnerStockChange } = await import("@/lib/pharmacy.server");
    return applyOwnerStockChange(context.userId, data);
  });

export const saveImport = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((rows: ImportRow[]) => rows)
  .handler(async ({ context, data }) => {
    const { confirmImport } = await import("@/lib/pharmacy.server");
    return confirmImport(context.userId, data);
  });

export const saveShop = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    (input: {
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
    }) => input,
  )
  .handler(async ({ context, data }) => {
    const { saveShopProfile } = await import("@/lib/pharmacy.server");
    return saveShopProfile(context.userId, data);
  });
