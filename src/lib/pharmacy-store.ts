import { create } from "zustand";
import { getOwnerCatalog, getPublicCatalog } from "@/lib/pharmacy-api";
import {
  DEFAULT_SHOP,
  formatUpdatedOn,
  type Medicine,
  type PublicMedicine,
  type ShopProfile,
} from "@/lib/pharmacy";
import type { OwnerCatalog, PublicCatalog } from "@/lib/pharmacy";

type State = {
  shop: ShopProfile;
  publicMedicines: PublicMedicine[];
  medicines: Medicine[];
  stockUpdatedOn: string | null;
  updatedAt: string;
  hasOwner: boolean;
  isOwner: boolean;
  ready: boolean;
  loadPublic: () => Promise<void>;
  loadOwner: () => Promise<OwnerCatalog | null>;
  applyPublic: (catalog: PublicCatalog) => void;
  applyOwner: (catalog: OwnerCatalog) => void;
};

function stampLabel(iso: string | null): string {
  return formatUpdatedOn(iso);
}

export const usePharmacy = create<State>((set) => ({
  shop: DEFAULT_SHOP,
  publicMedicines: [],
  medicines: [],
  stockUpdatedOn: null,
  updatedAt: "",
  hasOwner: false,
  isOwner: false,
  ready: false,
  applyPublic: (catalog) =>
    set({
      shop: catalog.shop,
      publicMedicines: catalog.medicines,
      stockUpdatedOn: catalog.stockUpdatedOn,
      updatedAt: stampLabel(catalog.stockUpdatedOn),
      hasOwner: catalog.hasOwner,
      ready: true,
    }),
  applyOwner: (catalog) =>
    set({
      shop: catalog.shop,
      medicines: catalog.medicines,
      publicMedicines: catalog.medicines.map((item) => ({
        id: item.id,
        brand: item.brand,
        generic: item.generic,
        manufacturer: item.manufacturer,
        category: item.category,
        mrp: item.mrp,
        prescription: item.prescription,
        status: item.quantity <= 0 ? "out" : item.quantity <= item.lowLimit ? "low" : "in",
      })),
      stockUpdatedOn: catalog.stockUpdatedOn,
      updatedAt: stampLabel(catalog.stockUpdatedOn),
      isOwner: catalog.isOwner,
      hasOwner: true,
      ready: true,
    }),
  loadPublic: async () => {
    const catalog = await getPublicCatalog();
    set({
      shop: catalog.shop,
      publicMedicines: catalog.medicines,
      stockUpdatedOn: catalog.stockUpdatedOn,
      updatedAt: stampLabel(catalog.stockUpdatedOn),
      hasOwner: catalog.hasOwner,
      ready: true,
    });
  },
  loadOwner: async () => {
    try {
      const catalog = await getOwnerCatalog();
      set({
        shop: catalog.shop,
        medicines: catalog.medicines,
        stockUpdatedOn: catalog.stockUpdatedOn,
        updatedAt: stampLabel(catalog.stockUpdatedOn),
        isOwner: catalog.isOwner,
        hasOwner: true,
        ready: true,
      });
      return catalog;
    } catch {
      return null;
    }
  },
}));
