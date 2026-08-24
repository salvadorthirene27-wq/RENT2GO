import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, isNotNull, lte, sql } from "drizzle-orm";

import { getDb } from "@/db";
import { bookings, cancellationRequests, ledgerEntries, payments, recommendationEvents, refunds, tourPackages, users, vehicles } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

function csv(value: unknown) { const text = String(value ?? ""); return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; }
function date(value: string | null, fallback: Date, end = false) { const parsed = value ? new Date(`${value}T${end ? "23:59:59" : "00:00:00"}+08:00`) : fallback; return Number.isNaN(parsed.getTime()) ? fallback : parsed; }

export async function GET(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const defaultTo = new Date(); const defaultFrom = new Date(defaultTo); defaultFrom.setMonth(defaultFrom.getMonth() - 11); const from = date(request.nextUrl.searchParams.get("from"), defaultFrom); const to = date(request.nextUrl.searchParams.get("to"), defaultTo, true); const db = getDb(); const bookingScope = and(gte(bookings.createdAt, from), lte(bookings.createdAt, to));
  const [monthly, fleet, tours, statuses, refundRows, partnerRows, recommendationRows, cancellations, rejections] = await Promise.all([
    db.select({ label: sql<string>`to_char(date_trunc('month', ${bookings.createdAt}), 'YYYY-MM')`, value: sql<number>`count(*)::int`, amount: sql<number>`coalesce(sum(${bookings.totalAmountCents}),0)::bigint` }).from(bookings).where(bookingScope).groupBy(sql`date_trunc('month', ${bookings.createdAt})`),
    db.select({ label: sql<string>`${vehicles.brand} || ' ' || ${vehicles.name}`, value: sql<number>`count(${bookings.id})::int`, amount: sql<number>`coalesce(sum(${bookings.baseAmountCents}),0)::bigint` }).from(vehicles).leftJoin(bookings, and(eq(bookings.vehicleId, vehicles.id), bookingScope)).groupBy(vehicles.id).orderBy(desc(sql`count(${bookings.id})`)),
    db.select({ label: tourPackages.name, value: sql<number>`count(${bookings.id})::int`, amount: sql<number>`coalesce(sum(${bookings.guestCount}),0)::bigint` }).from(tourPackages).leftJoin(bookings, and(eq(bookings.tourPackageId, tourPackages.id), bookingScope)).groupBy(tourPackages.id).orderBy(desc(sql`count(${bookings.id})`)),
    db.select({ label: payments.status, value: sql<number>`count(*)::int`, amount: sql<number>`coalesce(sum(${payments.amountCents}),0)::bigint` }).from(payments).where(and(gte(payments.createdAt, from), lte(payments.createdAt, to))).groupBy(payments.status),
    db.select({ label: sql<string>`to_char(date_trunc('month', ${refunds.createdAt}), 'YYYY-MM')`, value: sql<number>`count(*)::int`, amount: sql<number>`coalesce(sum(${refunds.amountCents}),0)::bigint` }).from(refunds).where(and(gte(refunds.createdAt, from), lte(refunds.createdAt, to))).groupBy(sql`date_trunc('month', ${refunds.createdAt})`),
    db.select({ label: users.fullName, value: sql<number>`count(${ledgerEntries.id})::int`, amount: sql<number>`coalesce(sum(${ledgerEntries.amountCents}),0)::bigint` }).from(users).leftJoin(ledgerEntries, and(eq(ledgerEntries.userId, users.id), gte(ledgerEntries.occurredAt, from), lte(ledgerEntries.occurredAt, to))).where(eq(users.role, "cosigner")).groupBy(users.id),
    db.select({ label: sql<string>`case when ${recommendationEvents.selectedVehicleId} is not null then 'Vehicle selected' when ${recommendationEvents.selectedTourId} is not null then 'Tour selected' else 'No selection' end`, value: sql<number>`count(*)::int`, amount: sql<number>`0::bigint` }).from(recommendationEvents).where(and(gte(recommendationEvents.createdAt, from), lte(recommendationEvents.createdAt, to))).groupBy(sql`case when ${recommendationEvents.selectedVehicleId} is not null then 'Vehicle selected' when ${recommendationEvents.selectedTourId} is not null then 'Tour selected' else 'No selection' end`),
    db.select({ label: cancellationRequests.reason, value: sql<number>`count(*)::int`, amount: sql<number>`coalesce(sum(${cancellationRequests.refundableAmountCents}),0)::bigint` }).from(cancellationRequests).where(and(gte(cancellationRequests.createdAt, from), lte(cancellationRequests.createdAt, to))).groupBy(cancellationRequests.reason),
    db.select({ label: bookings.rejectionReason, value: sql<number>`count(*)::int`, amount: sql<number>`0::bigint` }).from(bookings).where(and(bookingScope, isNotNull(bookings.rejectionReason))).groupBy(bookings.rejectionReason),
  ]);
  const sections = [["booking_demand", monthly], ["vehicle_demand", fleet], ["tour_demand", tours], ["payment_status", statuses], ["refunds", refundRows], ["cosigner_ledger", partnerRows], ["recommendations", recommendationRows], ["cancellations", cancellations], ["rejections", rejections]] as const;
  const lines = [["Section", "Dimension", "Count", "Amount PHP"].join(","), ...sections.flatMap(([section, rows]) => rows.map((row) => [section, row.label, row.value, (Number(row.amount) / 100).toFixed(2)].map(csv).join(",")))];
  return new NextResponse(lines.join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="rent2go-analytics-${from.toISOString().slice(0, 10)}-${to.toISOString().slice(0, 10)}.csv"`, "Cache-Control": "private, no-store" } });
}
