import {
  expiryAlerts,
  findMedicine,
  formatExpiry,
  kolkataToday,
  parseStockLine,
  statusLabel,
  stockStatus,
  type Medicine,
} from "./pharmacy.ts";

export type ChatIntent =
  | { kind: "help" }
  | { kind: "summary" }
  | { kind: "list"; list: "low" | "out" | "soon" | "expired" }
  | { kind: "lookup"; medicine: Medicine }
  | { kind: "writeoff" }
  | { kind: "stock"; medicine: Medicine; amount: number; mode: "add" | "set" }
  | { kind: "unknown"; text: string };

export function parseOwnerChat(text: string, medicines: Medicine[]): ChatIntent {
  const raw = text.trim();
  const q = raw.toLowerCase().replace(/[?!.]/g, " ").replace(/\s+/g, " ").trim();
  if (!q) return { kind: "unknown", text: "Type a question or a stock change." };
  if (/^(help|hi|hello|what can you do|commands)$/.test(q)) return { kind: "help" };
  if (/\b(today|summary|overview|how is (the )?shop)\b/.test(q)) return { kind: "summary" };
  if (/\bwrite\s*off\b/.test(q) && /\bexpired\b/.test(q)) return { kind: "writeoff" };
  if (/\b(expir(y|ing|es)|soon)\b/.test(q) && !/\d/.test(q)) return { kind: "list", list: "soon" };
  if (/\bexpired\b/.test(q) && !/\d/.test(q)) return { kind: "list", list: "expired" };
  if (/\b(out of stock|out|finished|empty)\b/.test(q) && !/\d/.test(q)) return { kind: "list", list: "out" };
  if (/\b(low|running low|short)\b/.test(q) && !/\d/.test(q)) return { kind: "list", list: "low" };

  const stock = parseStockLine(raw, medicines);
  if (!("error" in stock)) return { kind: "stock", medicine: stock.medicine, amount: stock.amount, mode: stock.mode };

  const lookup = findMedicine(medicines, q.replace(/\b(is|the|stock|status|of|how much|available|check)\b/g, " "));
  if (lookup) return { kind: "lookup", medicine: lookup };

  return { kind: "unknown", text: "Try “what’s low?”, “what’s expiring?”, “Dolo”, “Crocin 40”, or “set Dolo to 30”." };
}

export function replyForIntent(intent: ChatIntent, medicines: Medicine[]): string {
  const today = kolkataToday();
  const alerts = expiryAlerts(medicines, today);
  if (intent.kind === "help") {
    return "Ask what’s low, out, expiring, or expired. Name a medicine for its status. Change stock with “Crocin 40” or “set Dolo to 30”. Say “write off expired” to clear expired packs.";
  }
  if (intent.kind === "summary") {
    const low = medicines.filter((item) => stockStatus(item) === "low").length;
    const out = medicines.filter((item) => stockStatus(item) === "out").length;
    return `Today: ${medicines.length} medicines, ${low} low, ${out} out, ${alerts.soon.length} expiring soon, ${alerts.expired.length} expired.`;
  }
  if (intent.kind === "list") {
    if (intent.list === "low" || intent.list === "out") {
      const rows = medicines.filter((item) => stockStatus(item) === intent.list);
      if (!rows.length) return intent.list === "low" ? "Nothing is low right now." : "Nothing is out of stock.";
      return rows.map((item) => `${item.brand}: ${statusLabel(stockStatus(item))}, ${item.quantity} available`).join("\n");
    }
    const rows = intent.list === "soon" ? alerts.soon : alerts.expired;
    if (!rows.length) return intent.list === "soon" ? "No batches expire in the next 90 days." : "No expired batches have stock on hand.";
    return rows.map(({ medicine, batch }) => `${medicine.brand} · ${batch.batchNumber} · ${formatExpiry(batch.expiryDate)} · qty ${batch.quantity}`).join("\n");
  }
  if (intent.kind === "lookup") {
    const next = intent.medicine.batches
      .filter((batch) => batch.quantity > 0)
      .map((batch) => `${batch.batchNumber} expires ${formatExpiry(batch.expiryDate)}`)
      .join("; ");
    return `${intent.medicine.brand} is ${statusLabel(stockStatus(intent.medicine)).toLowerCase()} with ${intent.medicine.quantity} available. ${next || "No batches on hand."}`;
  }
  if (intent.kind === "writeoff") {
    if (!alerts.expired.length) return "There is no expired stock to write off.";
    return `Write off ${alerts.expired.length} expired ${alerts.expired.length === 1 ? "batch" : "batches"}? Quantity on those batches becomes zero.`;
  }
  if (intent.kind === "stock") {
    const next = intent.mode === "add" ? intent.medicine.quantity + intent.amount : intent.amount;
    return `${intent.mode === "add" ? "Add" : "Set"} ${intent.medicine.brand}: ${intent.amount}. New sellable stock would be ${next}. Confirm?`;
  }
  return intent.text;
}
