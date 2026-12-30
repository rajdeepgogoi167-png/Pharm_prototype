import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseOwnerChat, replyForIntent } from "./owner-chat.ts";
import type { Medicine } from "./pharmacy.ts";

const medicines: Medicine[] = [
  {
    id: "dolo",
    brand: "Dolo 650",
    generic: "Paracetamol",
    manufacturer: "Micro Labs",
    category: "OTC",
    mrp: 34,
    prescription: false,
    quantity: 18,
    lowLimit: 30,
    batches: [{ id: "dolo-a", batchNumber: "DEMO-DL-077", expiryDate: "2027-01-18", quantity: 18, mrp: 34 }],
  },
  {
    id: "azee",
    brand: "Azee 500",
    generic: "Azithromycin",
    manufacturer: "Cipla",
    category: "Prescription",
    mrp: 132,
    prescription: true,
    quantity: 0,
    lowLimit: 12,
    batches: [{ id: "azee-a", batchNumber: "DEMO-AZ-019", expiryDate: "2026-10-31", quantity: 8, mrp: 132 }],
  },
];

describe("owner chat", () => {
  it("answers stock questions without treating them as quantity updates", () => {
    assert.equal(parseOwnerChat("what's low?", medicines).kind, "list");
    assert.equal(parseOwnerChat("what's expiring?", medicines).kind, "list");
    assert.equal(parseOwnerChat("Dolo", medicines).kind, "lookup");
  });

  it("still accepts a stock change", () => {
    const intent = parseOwnerChat("set Dolo to 30", medicines);
    assert.equal(intent.kind, "stock");
    if (intent.kind === "stock") {
      assert.equal(intent.amount, 30);
      assert.equal(intent.mode, "set");
    }
  });

  it("asks before writing off expired stock", () => {
    const intent = parseOwnerChat("write off expired", medicines);
    assert.equal(intent.kind, "writeoff");
    assert.match(replyForIntent(intent, medicines), /Write off 1 expired batch/);
  });
});
