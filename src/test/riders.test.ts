import { describe, expect, it } from "vitest";

import { autoRider, campusRiders, riderProblem } from "@/lib/riders";

const delsu = "delsu";
const unilag = "unilag";
const rider = (id: string, university_id: string, is_active = true) => ({
  id,
  university_id,
  is_active,
});
const order = (fulfilment: string, university_id: string, status = "paid") => ({
  fulfilment,
  university_id,
  status,
});

describe("riders are specific to a university", () => {
  it("only lists a campus's own active riders", () => {
    const riders = [rider("a", delsu), rider("b", unilag), rider("c", delsu, false)];
    expect(campusRiders(riders, delsu).map((r) => r.id)).toEqual(["a"]);
  });

  it("refuses a rider from another campus", () => {
    expect(riderProblem(order("delivery", delsu), rider("b", unilag))).toBe(
      "This rider works on a different campus",
    );
    expect(riderProblem(order("delivery", delsu), rider("a", delsu))).toBeNull();
  });

  it("refuses pickup orders, closed orders and inactive riders", () => {
    expect(riderProblem(order("pickup", delsu), rider("a", delsu))).not.toBeNull();
    expect(riderProblem(order("delivery", delsu, "completed"), rider("a", delsu))).not.toBeNull();
    expect(riderProblem(order("delivery", delsu), rider("a", delsu, false))).not.toBeNull();
  });

  it("assigns the campus's only rider automatically, and nobody when there is a choice", () => {
    expect(autoRider(order("delivery", delsu), [rider("a", delsu), rider("b", unilag)])?.id).toBe(
      "a",
    );
    expect(autoRider(order("delivery", delsu), [rider("a", delsu), rider("d", delsu)])).toBeNull();
    expect(autoRider(order("delivery", delsu), [rider("b", unilag)])).toBeNull();
    expect(autoRider(order("pickup", delsu), [rider("a", delsu)])).toBeNull();
  });
});
