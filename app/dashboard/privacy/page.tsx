import Link from "next/link";
import { desc, eq } from "drizzle-orm";

import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { PrivacyRequestForm } from "@/components/privacy-request-form";
import { getDb } from "@/db";
import { privacyRequests } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export default async function PrivacyRequestsPage() { const user = await requireUser(); const rows = await getDb().select().from(privacyRequests).where(eq(privacyRequests.userId, user.id)).orderBy(desc(privacyRequests.createdAt)); return <DashboardShell eyebrow="Privacy rights" title="Access, correct, or delete eligible data" description="Submit a traceable request and follow VSME's identity verification, lawful-retention review, and completion status."><div className="dashboard-grid"><section className="panel"><h2>Your requests</h2>{rows.length ? rows.map((item) => <div className="data-row" key={item.id}><div><strong>{item.requestType} request</strong><p>{item.details} · submitted {item.createdAt.toLocaleDateString("en-PH")}</p>{item.decisionNotes ? <p>{item.decisionNotes}</p> : null}</div><div className="data-row__right"><span className="status-pill">{item.status.replaceAll("_", " ")}</span>{item.requestType === "access" && item.status === "completed" ? <a className="button button--ghost button--small" href={`/api/privacy/requests/${item.id}/export`}>Download data</a> : null}</div></div>) : <EmptyState>No privacy requests have been submitted.</EmptyState>}</section><aside className="panel"><h2>New request</h2><PrivacyRequestForm /><div className="panel-divider"><Link className="button button--ghost button--small" href="/privacy">Read the privacy notice</Link></div></aside></div></DashboardShell>; }

\n