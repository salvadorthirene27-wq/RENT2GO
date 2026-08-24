import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { Bell, CheckCircle2 } from "lucide-react";

import { EmptyState, Metric } from "@/components/dashboard-shell";
import { NotificationActions } from "@/components/notification-actions";
import { NotificationPreferencesForm } from "@/components/notification-preferences-form";
import { getDb } from "@/db";
import { notificationPreferences, notifications } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { dashboardForRole } from "@/lib/auth";

export default async function NotificationsPage() {
  const user = await requireUser(); const db = getDb(); const rows = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(100); const unread = rows.filter((item) => !item.readAt).length;
  const [[allCount], preferenceRows] = await Promise.all([db.select({ value: sql<number>`count(*)::int` }).from(notifications).where(eq(notifications.userId, user.id)), db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, user.id)).limit(1)]);
  const preference = preferenceRows[0] || { emailEnabled: true, emailCategories: ["booking", "document", "payment", "agreement", "withdrawal", "security"] };
  return <section className="dashboard-layout"><div className="shell"><header className="dashboard-header"><div><p className="eyebrow">Account activity</p><h1>Notifications</h1><p>Booking, requirement, payment, agreement, and payout updates are retained here even when outbound email is unavailable.</p></div><div className="header-actions"><Link className="button button--ghost" href={dashboardForRole(user.role)}>Back to workspace</Link>{unread ? <NotificationActions all /> : null}</div></header>
    <div className="metric-grid"><Metric label="Unread" value={unread} /><Metric label="All notifications" value={allCount.value} /></div>
    <div className="dashboard-grid dashboard-section"><section className="panel"><div className="notification-list">{rows.length ? rows.map((item) => <article className={`notification-item ${item.readAt ? "" : "is-unread"}`} key={item.id}><span className="notification-item__icon">{item.readAt ? <CheckCircle2 /> : <Bell />}</span><div><div className="card-kicker"><span>{item.category}</span><time>{item.createdAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time></div><h2>{item.title}</h2><p>{item.message}</p><div className="notification-item__actions">{item.href ? <Link className="button button--primary button--small" href={item.href}>Open record</Link> : null}{!item.readAt ? <NotificationActions id={item.id} /> : null}</div></div></article>) : <EmptyState>No notifications yet. Workflow updates will appear here.</EmptyState>}</div></section><aside className="panel"><p className="eyebrow">Delivery preferences</p><h2>Choose your email updates</h2><NotificationPreferencesForm initial={{ emailEnabled: preference.emailEnabled, emailCategories: preference.emailCategories }} /></aside></div>
  </div></section>;
}
