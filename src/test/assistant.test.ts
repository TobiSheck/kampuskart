import { describe, expect, it } from "vitest";

import { buildCampusFacts } from "@/lib/assistant";

const base = {
  campus: { name: "Delta State University", campus: "Abraka Campus", city: "Abraka", status: "live" },
  pickupPoints: [{ name: "Main gate pickup point", details: "" }],
  products: [{ name: "Jollof rice", price: 1500, unitNote: "per plate", stock: 0, shop: "Mama T" }],
  deliveryFee: 500,
  checkoutOpen: true,
};

describe("facts given to the reply helper", () => {
  it("states the delivery fee, the no-cash rule and the pickup points", () => {
    const facts = buildCampusFacts(base);
    expect(facts).toContain("₦500 per order");
    expect(facts).toContain("No cash on delivery");
    expect(facts).toContain("Main gate pickup point");
    expect(facts).toContain("Jollof rice, ₦1,500 per plate, from Mama T, sold out");
  });

  it("says checkout is closed while bank details are missing", () => {
    expect(buildCampusFacts({ ...base, checkoutOpen: false })).toContain("Checkout: not open yet");
  });

  it("has no field that could carry bank account details", () => {
    const withExtra = { ...base, accountNumber: "0123456789", bankName: "Zenith" };
    const facts = buildCampusFacts(withExtra);
    expect(facts).not.toContain("0123456789");
    expect(facts).not.toContain("Zenith");
  });
});
