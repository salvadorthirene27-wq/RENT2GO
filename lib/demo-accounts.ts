export const DEMO_PASSWORD = "Rent2GoDemo!2026";

export const DEMO_ACCOUNTS = [
  {
    role: "Super Admin",
    email: "superadmin@rent2go.demo",
    password: DEMO_PASSWORD,
    description: "Platform governance, user access, audit activity, and system oversight.",
  },
  {
    role: "Agency Admin",
    email: "agency@rent2go.demo",
    password: DEMO_PASSWORD,
    description: "Bookings, approvals, documents, fleet operations, payouts, and reports.",
  },
  {
    role: "Cosigner",
    email: "cosigner@rent2go.demo",
    password: DEMO_PASSWORD,
    description: "Consigned vehicles, availability, recorded earnings, and withdrawals.",
  },
  {
    role: "Renter",
    email: "renter@rent2go.demo",
    password: DEMO_PASSWORD,
    description: "Trip requests, requirements, agreements, payments, and rental status.",
  },
] as const;

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];
