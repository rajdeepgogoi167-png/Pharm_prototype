import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addToSoonestBatch,
  availableQuantity,
  batchLife,
  daysUntil,
  isIsoDate,
  nearestSellableExpiry,
  setAvailableQuantity,
  writeOffExpired,
  type Batch,
} from "./expiry.ts";

const today = "2026-12-30";

function batch(partial: Partial<Batch> & Pick<Batch, "id" | "expiryDate" | "quantity">): Batch {
  return {
    batchNumber: partial.batchNumber ?? partial.id,
    mrp: partial.mrp ?? 10,
    ...partial,
  };
}

describe("expiry dates", () => {
  it("accepts real calendar dates only", () => {
    assert.equal(isIsoDate("2027-02-28"), true);
    assert.equal(isIsoDate("2027-02-29"), false);
    assert.equal(isIsoDate("30-12-2026"), false);
  });

  it("treats today as still sellable and yesterday as expired", () => {
    assert.equal(daysUntil("2026-12-30", today), 0);
    assert.equal(batchLife(batch({ id: "a", expiryDate: "2026-12-30", quantity: 4 }), today), "soon");
    assert.equal(batchLife(batch({ id: "b", expiryDate: "2026-12-29", quantity: 4 }), today), "expired");
  });

  it("flags stock inside 90 days as expiring soon", () => {
    assert.equal(batchLife(batch({ id: "c", expiryDate: "2027-03-30", quantity: 2 }), today), "soon");
    assert.equal(batchLife(batch({ id: "d", expiryDate: "2027-03-31", quantity: 2 }), today), "ok");
  });

  it("never counts expired batches as available", () => {
    const item = {
      lowLimit: 10,
      batches: [
        batch({ id: "good", expiryDate: "2027-08-01", quantity: 12 }),
        batch({ id: "old", expiryDate: "2026-11-01", quantity: 40 }),
      ],
    };
    assert.equal(availableQuantity(item, today), 12);
    assert.equal(nearestSellableExpiry(item, today), "2027-08-01");
  });

  it("adds new stock to the soonest sellable batch", () => {
    const next = addToSoonestBatch(
      [
        batch({ id: "later", expiryDate: "2028-01-01", quantity: 5 }),
        batch({ id: "sooner", expiryDate: "2027-06-01", quantity: 3 }),
      ],
      4,
      today,
      batch({ id: "new", expiryDate: "2027-12-30", quantity: 0 }),
    );
    assert.equal(next.find((item) => item.id === "sooner")?.quantity, 7);
    assert.equal(next.find((item) => item.id === "later")?.quantity, 5);
  });

  it("reduces available stock from the soonest batch first", () => {
    const next = setAvailableQuantity(
      [
        batch({ id: "later", expiryDate: "2028-01-01", quantity: 10 }),
        batch({ id: "sooner", expiryDate: "2027-06-01", quantity: 6 }),
        batch({ id: "old", expiryDate: "2026-10-01", quantity: 9 }),
      ],
      8,
      today,
      batch({ id: "new", expiryDate: "2027-12-30", quantity: 0 }),
    );
    assert.equal(availableQuantity({ lowLimit: 0, batches: next }, today), 8);
    assert.equal(next.find((item) => item.id === "sooner")?.quantity, 0);
    assert.equal(next.find((item) => item.id === "later")?.quantity, 8);
    assert.equal(next.find((item) => item.id === "old")?.quantity, 9);
  });

  it("writes off expired quantity without touching sellable stock", () => {
    const next = writeOffExpired(
      [
        batch({ id: "good", expiryDate: "2027-08-01", quantity: 12 }),
        batch({ id: "old", expiryDate: "2026-11-01", quantity: 40 }),
      ],
      today,
    );
    assert.equal(next.find((item) => item.id === "old")?.quantity, 0);
    assert.equal(next.find((item) => item.id === "good")?.quantity, 12);
  });
});
