import { describe, expect, it } from "vitest";

import { computePayout, computeTotals, nextSellerStatus } from "@/lib/pricing";

const frozen = { price: 5000, quantity: 2, category: "frozen-foods" };
const rice = { price: 3000, quantity: 1, category: "groceries" };

describe("student discount", () => {
  it("gives verified students 10% off frozen foods in January 2027", () => {
    const t = computeTotals({
      lines: [frozen, rice],
      verifiedStudent: true,
      now: new Date("2027-01-15T12:00:00+01:00"),
      fulfilment: "pickup",
      deliveryFee: 500,
    });
    expect(t).toEqual({ subtotal: 13000, discount: 1000, deliveryFee: 0, total: 12000 });
  });

  it("gives no discount to unverified buyers", () => {
    const t = computeTotals({
      lines: [frozen],
      verifiedStudent: false,
      now: new Date("2027-01-15T12:00:00+01:00"),
      fulfilment: "pickup",
      deliveryFee: 0,
    });
    expect(t.discount).toBe(0);
  });

  it("gives no discount outside 1–31 January 2027", () => {
    for (const day of ["2026-12-31T23:59:00+01:00", "2027-02-01T00:00:00+01:00"]) {
      const t = computeTotals({
        lines: [frozen],
        verifiedStudent: true,
        now: new Date(day),
        fulfilment: "pickup",
        deliveryFee: 0,
      });
      expect(t.discount).toBe(0);
    }
  });
});

describe("delivery fee", () => {
  it("is charged on delivery only", () => {
    const base = {
      lines: [rice],
      verifiedStudent: false,
      now: new Date("2026-12-20"),
      deliveryFee: 500,
    };
    expect(computeTotals({ ...base, fulfilment: "delivery" }).total).toBe(3500);
    expect(computeTotals({ ...base, fulfilment: "pickup" }).total).toBe(3000);
  });
});

describe("seller payout", () => {
  it("deducts the marketplace fee from the goods total", () => {
    expect(computePayout({ subtotal: 10000, discount: 1000, feePercent: 10 })).toEqual({
      fee: 900,
      payout: 8100,
    });
  });
});

describe("order status", () => {
  it("only lets a seller mark a paid order ready", () => {
    expect(nextSellerStatus("paid", "pickup", "ready")).toBe("ready");
    expect(nextSellerStatus("payment_submitted", "pickup", "ready")).toBeNull();
  });

  it("requires delivery orders to go out before they complete", () => {
    expect(nextSellerStatus("ready", "delivery", "completed")).toBeNull();
    expect(nextSellerStatus("ready", "delivery", "out_for_delivery")).toBe("out_for_delivery");
    expect(nextSellerStatus("out_for_delivery", "delivery", "completed")).toBe("completed");
    expect(nextSellerStatus("ready", "pickup", "completed")).toBe("completed");
  });
});
