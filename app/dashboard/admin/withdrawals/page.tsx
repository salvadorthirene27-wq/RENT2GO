import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { withdrawalRequests } from "@/db/schema";
import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { WithdrawalActions } from "@/components/withdrawal-actions";
import { requireUser } from "@/lib/auth";
import { formatPeso } from "@/lib/catalog";
export default async function WithdrawalsPage() { await requireUser(["admin", "super_admin"]); const rows = await getDb().select().from(withdrawalRequests).orderBy(desc(withdrawalRequests.createdAt)); return <DashboardShell eyebrow="Cosigner accounting" title="Withdrawal control" description="Every approval, payout reference, rejection, and ledger entry remains attributable."><section className="panel"><h2>Requests</h2>{rows.length ? rows.map((item) => <div className="data-row data-row--actions" key={item.id}><div><strong>{formatPeso(item.amountCents)}</strong><p>{item.payoutMethod} · {item.payoutAccountMasked}</p></div><div className="data-row__right"><span className="status-pill">{item.status}</span><WithdrawalActions id={item.id} status={item.status} /></div></div>) : <EmptyState>No withdrawal requests.</EmptyState>}</section></DashboardShell>; }
