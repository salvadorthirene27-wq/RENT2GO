import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { getDb } from "@/db";
import { withdrawalRequests } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user || user.role !== "cosigner") return NextResponse.json({ error: "Cosigner access required." }, { status: 403 }); const { id } = await params;
  const [withdrawal] = await getDb().select().from(withdrawalRequests).where(and(eq(withdrawalRequests.id, id), eq(withdrawalRequests.cosignerId, user.id), eq(withdrawalRequests.status, "paid"))).limit(1); if (!withdrawal) return NextResponse.json({ error: "Paid withdrawal receipt not found." }, { status: 404 });
  const document = await PDFDocument.create(); const page = document.addPage([500, 420]); const font = await document.embedFont(StandardFonts.Helvetica); const bold = await document.embedFont(StandardFonts.HelveticaBold); page.drawText("Rent2Go payout receipt", { x: 44, y: 365, size: 20, font: bold, color: rgb(.06, .24, .17) }); const rows = [["Cosigner", user.fullName], ["Amount", `PHP ${(withdrawal.amountCents / 100).toFixed(2)}`], ["Method", withdrawal.payoutMethod.toUpperCase()], ["Account", withdrawal.payoutAccountMasked], ["Reference", withdrawal.payoutReference || "Not recorded"], ["Reviewed", withdrawal.reviewedAt?.toISOString() || "Not recorded"], ["Request ID", withdrawal.id]]; rows.forEach(([label, value], index) => { const y = 315 - index * 36; page.drawText(label, { x: 44, y, size: 8, font: bold, color: rgb(.35, .42, .39) }); page.drawText(value, { x: 145, y, size: 10, font, color: rgb(.08, .15, .12) }); }); const bytes = await document.save(); return new NextResponse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="rent2go-payout-${withdrawal.id}.pdf"`, "Cache-Control": "private, no-store" } });
}

\n