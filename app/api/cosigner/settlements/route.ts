import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { getDb } from "@/db";
import { bookings, ledgerEntries, vehicles } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

function csv(value: unknown) { const text = String(value ?? ""); return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; }
function monthRange(value?: string | null) { const month = /^\d{4}-\d{2}$/.test(value || "") ? value! : new Date().toISOString().slice(0, 7); const from = new Date(`${month}-01T00:00:00+08:00`); const to = new Date(from); to.setMonth(to.getMonth() + 1); return { month, from, to }; }

export async function GET(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user || user.role !== "cosigner") return NextResponse.json({ error: "Cosigner access required." }, { status: 403 });
  const range = monthRange(request.nextUrl.searchParams.get("month")); const vehicleId = request.nextUrl.searchParams.get("vehicle"); const db = getDb();
  if (vehicleId) { const [owned] = await db.select({ id: vehicles.id }).from(vehicles).where(and(eq(vehicles.id, vehicleId), eq(vehicles.ownerId, user.id))).limit(1); if (!owned) return NextResponse.json({ error: "Vehicle is outside your account." }, { status: 403 }); }
  const rows = await db.select({ date: ledgerEntries.occurredAt, type: ledgerEntries.type, description: ledgerEntries.description, amountCents: ledgerEntries.amountCents, reference: bookings.reference, vehicle: vehicles.name, brand: vehicles.brand }).from(ledgerEntries).leftJoin(bookings, eq(bookings.id, ledgerEntries.bookingId)).leftJoin(vehicles, eq(vehicles.id, ledgerEntries.vehicleId)).where(and(eq(ledgerEntries.userId, user.id), gte(ledgerEntries.occurredAt, range.from), lte(ledgerEntries.occurredAt, range.to), vehicleId ? eq(ledgerEntries.vehicleId, vehicleId) : undefined)).orderBy(asc(ledgerEntries.occurredAt));
  const format = request.nextUrl.searchParams.get("format") || "pdf"; const filename = `rent2go-settlement-${range.month}`;
  if (format === "csv") { const lines = [["Date", "Booking", "Vehicle", "Type", "Description", "Amount PHP"].join(","), ...rows.map((row) => [row.date.toISOString(), row.reference, row.brand ? `${row.brand} ${row.vehicle}` : "", row.type, row.description, (row.amountCents / 100).toFixed(2)].map(csv).join(","))]; return new NextResponse(lines.join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}.csv"`, "Cache-Control": "private, no-store" } }); }
  const document = await PDFDocument.create(); const font = await document.embedFont(StandardFonts.Helvetica); const bold = await document.embedFont(StandardFonts.HelveticaBold); let page = document.addPage([612, 792]); let y = 744;
  const draw = (text: string, size = 9, strong = false, x = 48) => { if (y < 60) { page = document.addPage([612, 792]); y = 744; } page.drawText(text.replace(/[^\x20-\x7E]/g, " ").slice(0, 100), { x, y, size, font: strong ? bold : font, color: rgb(.08, .18, .14) }); y -= size + 7; };
  draw("VSME Travel & Tours - Rent2Go", 16, true); draw(`Monthly cosigner settlement: ${range.month}`, 12, true); draw(`Cosigner: ${user.fullName} (${user.email})`, 9); y -= 8; draw("Date       Booking       Vehicle                    Entry                 Amount", 8, true);
  for (const row of rows) draw(`${row.date.toISOString().slice(0, 10)}  ${(row.reference || "-").padEnd(12).slice(0, 12)}  ${(`${row.brand || ""} ${row.vehicle || ""}`).trim().padEnd(26).slice(0, 26)} ${row.type.padEnd(20).slice(0, 20)} PHP ${(row.amountCents / 100).toFixed(2)}`, 8);
  y -= 10; const total = rows.reduce((sum, row) => sum + row.amountCents, 0); draw(`Net ledger total: PHP ${(total / 100).toFixed(2)}`, 11, true); draw("Generated from recorded Rent2Go ledger entries. Review against payout references before approval.", 8);
  const bytes = await document.save(); const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer; return new NextResponse(body, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}.pdf"`, "Cache-Control": "private, no-store" } });
}

\n