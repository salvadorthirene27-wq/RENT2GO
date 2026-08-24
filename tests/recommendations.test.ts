import { describe, expect, it } from "vitest";
import { FEATURED_TOURS, FEATURED_VEHICLES } from "@/lib/catalog";
import { recommendTours, recommendVehicles } from "@/lib/recommendations";

describe("explainable recommendations", () => {
  it("excludes vehicles that cannot seat the group", () => { const results = recommendVehicles({ guests: 14, budgetCents: 2_000_000, durationDays: 2, tripType: "group" }, FEATURED_VEHICLES); expect(results.every((result) => result.item.capacity >= 14)).toBe(true); });
  it("prefers a sedan for a modest city trip", () => { const [first] = recommendVehicles({ guests: 2, budgetCents: 500_000, durationDays: 2, tripType: "city" }, FEATURED_VEHICLES); expect(first.item.category).toBe("Sedan"); expect(first.reasons).toContain("Efficient size for city travel"); });
  it("returns tour results with budget explanations", () => { const results = recommendTours({ guests: 2, budgetCents: 1_000_000, durationDays: 1, tripType: "tour" }, FEATURED_TOURS); expect(results).toHaveLength(3); expect(results[0].reasons.some((reason) => reason.includes("budget"))).toBe(true); });
});
