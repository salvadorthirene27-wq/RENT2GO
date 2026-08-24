export type Requirement = { type: "drivers_license" | "valid_id" | "barangay_clearance" | "pnp_clearance" | "nbi_clearance"; label: string; quantity: number };

export function requirementsForBooking(input: { kind: "vehicle" | "tour" | "custom"; rentalTerm: "short_term" | "long_term"; selfDrive?: boolean }): Requirement[] {
  if (input.kind !== "vehicle" || !input.selfDrive) return [{ type: "valid_id", label: "Valid government-issued ID", quantity: 1 }];
  const base: Requirement[] = [
    { type: "drivers_license", label: "Valid driver’s license", quantity: 1 },
    { type: "valid_id", label: "Additional valid government-issued ID", quantity: 1 },
  ];
  return input.rentalTerm === "long_term" ? [...base,
    { type: "barangay_clearance", label: "Barangay clearance", quantity: 1 },
    { type: "pnp_clearance", label: "PNP/police clearance", quantity: 1 },
    { type: "nbi_clearance", label: "NBI clearance", quantity: 1 },
  ] : base;
}

export function rentalDays(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00Z`).getTime();
  const end = new Date(`${endDate}T00:00:00Z`).getTime();
  return Math.max(1, Math.floor((end - start) / 86_400_000) + 1);
}
