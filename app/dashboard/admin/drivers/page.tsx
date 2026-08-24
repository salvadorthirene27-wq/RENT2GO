import { asc } from "drizzle-orm";

import { DashboardShell } from "@/components/dashboard-shell";
import { DriverManager } from "@/components/driver-manager";
import { getDb } from "@/db";
import { drivers } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export default async function DriversPage() {
  await requireUser(["admin", "super_admin"]);
  const rows = await getDb().select().from(drivers).orderBy(asc(drivers.fullName));
  return <DashboardShell eyebrow="Dispatch operations" title="Driver roster and scheduling" description="Maintain real driver records here, then assign them from a with-driver booking. Overlapping schedules are rejected server-side."><DriverManager drivers={rows} /></DashboardShell>;
}
