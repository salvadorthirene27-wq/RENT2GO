import { describe, expect, it } from "vitest";
import { rentalDays, requirementsForBooking } from "@/lib/booking-rules";

describe("rental business rules", () => {
  it("charges inclusive rental calendar days", () => { expect(rentalDays("2026-09-01", "2026-09-01")).toBe(1); expect(rentalDays("2026-09-01", "2026-09-03")).toBe(3); });
  it("requires clearances only for long-term self-drive rentals", () => { const short = requirementsForBooking({ kind: "vehicle", rentalTerm: "short_term", selfDrive: true }); const long = requirementsForBooking({ kind: "vehicle", rentalTerm: "long_term", selfDrive: true }); expect(short.map((item) => item.type)).toEqual(["drivers_license", "valid_id"]); expect(long.map((item) => item.type)).toEqual(["drivers_license", "valid_id", "barangay_clearance", "pnp_clearance", "nbi_clearance"]); });
  it("keeps with-driver/tour identity requirements minimal", () => { expect(requirementsForBooking({ kind: "tour", rentalTerm: "short_term", selfDrive: false })).toHaveLength(1); });
});
