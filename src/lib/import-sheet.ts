import { CATEGORIES, type Category } from "./pharmacy.ts";
import { isIsoDate } from "./expiry.ts";
import type { ImportRow } from "./pharmacy.ts";

export type PreviewRow = ImportRow & {
  line: number;
  action: "add" | "update";
  error: string | null;
};

const HEADER_ALIASES: Record<string, keyof ImportRow | ""> = {
  brand: "brand",
  name: "brand",
  medicine: "brand",
  generic: "generic",
  salt: "generic",
  manufacturer: "manufacturer",
  company: "manufacturer",
  category: "category",
  mrp: "mrp",
  price: "mrp",
  prescription: "prescription",
  rx: "prescription",
  lowlimit: "lowLimit",
  low_limit: "lowLimit",
  low: "lowLimit",
  batch: "batchNumber",
  batchnumber: "batchNumber",
  batch_number: "batchNumber",
  expiry: "expiryDate",
  expirydate: "expiryDate",
  expiry_date: "expiryDate",
  quantity: "quantity",
  qty: "quantity",
};

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((item) => item.some((value) => value.trim()));
}

function truthy(value: string): boolean {
  return /^(1|y|yes|true|rx|prescription)$/i.test(value.trim());
}

function asCategory(value: string): Category {
  const match = CATEGORIES.find((item) => item.toLowerCase() === value.trim().toLowerCase());
  return match ?? "OTC";
}

export function rowsFromTable(table: string[][], existingBrands: string[]): PreviewRow[] {
  if (!table.length) return [];
  const headers = table[0]!.map((item) => HEADER_ALIASES[normalizeHeader(item)] ?? "");
  const brands = new Set(existingBrands.map((item) => item.toLowerCase()));
  return table.slice(1).map((cells, index) => {
    const raw: Record<string, string> = {};
    headers.forEach((key, i) => {
      if (key) raw[key] = cells[i] ?? "";
    });
    const brand = (raw.brand ?? "").trim();
    const expiryDate = (raw.expiryDate ?? "").trim();
    const quantity = Number(raw.quantity ?? "0");
    const mrp = Number(raw.mrp ?? "0");
    const lowLimit = Number(raw.lowLimit ?? "0");
    let error: string | null = null;
    if (!brand) error = "Brand is missing.";
    else if (!isIsoDate(expiryDate)) error = "Expiry must look like 2027-03-31.";
    else if (!Number.isFinite(quantity) || quantity < 0) error = "Quantity must be zero or more.";
    else if (!Number.isFinite(mrp) || mrp < 0) error = "MRP must be zero or more.";
    return {
      line: index + 2,
      brand,
      generic: (raw.generic ?? "").trim(),
      manufacturer: (raw.manufacturer ?? "").trim(),
      category: asCategory(raw.category ?? "OTC"),
      mrp: Number.isFinite(mrp) ? mrp : 0,
      prescription: truthy(raw.prescription ?? ""),
      lowLimit: Number.isFinite(lowLimit) ? Math.max(0, Math.round(lowLimit)) : 0,
      batchNumber: (raw.batchNumber ?? "").trim() || "IMPORT",
      expiryDate,
      quantity: Number.isFinite(quantity) ? Math.max(0, Math.round(quantity)) : 0,
      action: brands.has(brand.toLowerCase()) ? "update" : "add",
      error,
    };
  });
}

export function parseCsvText(text: string, existingBrands: string[]): PreviewRow[] {
  return rowsFromTable(parseCsv(text), existingBrands);
}

export async function parseSpreadsheet(file: File, existingBrands: string[]): Promise<PreviewRow[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv") || file.type.includes("csv") || file.type === "text/plain") {
    return parseCsvText(await file.text(), existingBrands);
  }
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ""];
  if (!sheet) return [];
  const table = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, { header: 1, raw: false });
  return rowsFromTable(
    table.map((row) => row.map((cell) => (cell == null ? "" : String(cell)))),
    existingBrands,
  );
}
