import { describe, expect, it } from "vitest";

import { calculateFleetUtilization } from "@/lib/utilization";

const asOf = new Date("2026-08-22T12:00:00Z");

describe("fleet utilization", () => {
  it("counts inclusive booked days inside the reporting window", () => {
    const result = calculateFleetUtilization([{ startDate: "2026-08-20", endDate: "2026-08-22", status: "completed" }], 1, 90, asOf);
    expect(result.bookedDays).toBe(3);
    expect(result.percent).toBe(3);
  });

  it("clips bookings to the window and excludes rejected demand", () => {
    const result = calculateFleetUtilization([
      { startDate: "2026-07-15", endDate: "2026-08-02", status: "completed" },
      { startDate: "2026-08-01", endDate: "2026-08-10", status: "rejected" },
    ], 1, 30, asOf);
    expect(result.bookedDays).toBe(10);
    expect(result.windowStart).toBe("2026-07-24");
  });

  it("uses fleet capacity as the denominator", () => {
    const result = calculateFleetUtilization([{ startDate: "2026-08-13", endDate: "2026-08-22", status: "confirmed" }], 2, 10, asOf);
    expect(result.availableDays).toBe(20);
    expect(result.percent).toBe(50);
  });
});
