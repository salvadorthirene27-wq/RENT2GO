import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, bookings, users, vehicles } from "@/db/schema";
import { DashboardShell, EmptyState, Metric } from "@/components/dashboard-shell";
import { UserActions } from "@/components/user-actions";
import { requireUser } from "@/lib/auth";

export default async function SuperAdminDashboard() {
  const currentUser = await requireUser(["super_admin"]); const db = getDb();
  const [userCount] = await db.select({ value: sql<number>`count(*)::int` }).from(users);
  const [adminCount] = await db.select({ value: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "admin"));
  const [vehicleCount] = await db.select({ value: sql<number>`count(*)::int` }).from(vehicles);
  const [bookingCount] = await db.select({ value: sql<number>`count(*)::int` }).from(bookings);
  const latestUsers = await db.select({ id: users.id, fullName: users.fullName, email: users.email, role: users.role, status: users.status }).from(users).orderBy(desc(users.createdAt)).limit(12);
  const latestAudit = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8);
  return <DashboardShell eyebrow="Super administrator" title="Govern the whole platform." description="Manage identity, configuration, security oversight, and cross-workspace accountability.">
    <div className="metric-grid"><Metric label="All users" value={userCount.value} /><Metric label="Administrators" value={adminCount.value} /><Metric label="Fleet records" value={vehicleCount.value} /><Metric label="Bookings" value={bookingCount.value} /></div>
    <div className="dashboard-grid"><section className="panel"><h2>Newest accounts</h2>{latestUsers.length ? latestUsers.map((item) => <div className="data-row data-row--actions" key={item.id}><div><strong>{item.fullName}</strong><p>{item.email} · {item.role.replaceAll("_", " ")}</p></div><div className="data-row__right"><span className="status-pill">{item.status}</span><UserActions id={item.id} role={item.role} status={item.status} disabled={item.id === currentUser.id || item.role === "super_admin"} /></div></div>) : <EmptyState>No accounts have been created.</EmptyState>}</section><aside className="panel"><h2>Latest audit activity</h2>{latestAudit.length ? latestAudit.map((entry) => <div className="data-row" key={entry.id}><div><strong>{entry.action}</strong><p>{entry.entityType} · {entry.createdAt.toLocaleString("en-PH")}</p></div></div>) : <EmptyState>No audit activity recorded.</EmptyState>}</aside></div>
  </DashboardShell>;
}
