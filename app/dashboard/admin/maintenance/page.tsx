import { desc } from "drizzle-orm";

import { DashboardShell } from "@/components/dashboard-shell";
import { MaintenanceManager } from "@/components/maintenance-manager";
import { getDb } from "@/db";
import { vehicleMaintenanceRecords, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export default async function MaintenancePage() {
  await requireUser(["admin", "super_admin"]); const db = getDb();
  const [fleet, records] = await Promise.all([db.select().from(vehicles).orderBy(vehicles.brand, vehicles.model), db.select().from(vehicleMaintenanceRecords).orderBy(desc(vehicleMaintenanceRecords.scheduledFor))]);
  return <DashboardShell eyebrow="Fleet care" title="Maintenance scheduling and service history" description="In-progress service automatically removes a vehicle from availability. Completion restores its operational status only after other active service and booking records are checked."><MaintenanceManager vehicles={fleet.map((vehicle) => ({ id: vehicle.id, label: `${vehicle.year} ${vehicle.brand} ${vehicle.model} · ${vehicle.plateNumber || "plate pending"}` }))} records={records} /></DashboardShell>;
}
