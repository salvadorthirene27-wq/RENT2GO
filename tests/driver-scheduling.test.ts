import { describe, expect, it } from "vitest";

import { findDriverConflict, schedulesOverlap } from "@/lib/driver-scheduling";

describe("driver scheduling", () => {
  it("treats inclusive rental dates as overlapping", () => {
    expect(schedulesOverlap({ startDate: "2026-09-01", endDate: "2026-09-03" }, { startDate: "2026-09-03", endDate: "2026-09-04" })).toBe(true);
  });
  it("ignores completed schedules", () => {
    expect(findDriverConflict({ bookingId: "new", startDate: "2026-09-01", endDate: "2026-09-02" }, [{ bookingId: "old", startDate: "2026-09-01", endDate: "2026-09-02", status: "completed" }])).toBeUndefined();
  });
});
