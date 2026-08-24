import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { agreements, bookings } from "@/db/schema";
import { applySignatureToPdf } from "@/lib/agreement";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { privacyHash, sha256 } from "@/lib/security";
import { getStoredBytes, putPrivateObject } from "@/lib/storage";
import { createNotification, notifyRoles } from "@/lib/notifications";

const schema = z.object({ signerName: z.string().trim().min(2).max(160), signatureDataUrl: z.string().startsWith("data:image/png;base64,").max(700_000), consent: z.literal(true) });
export async function POST(request: NextRequest, { params }: { params: Promise<{ bookingId: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Provide your name, drawn signature, and explicit consent." }, { status: 400 });
  if (input.data.signerName.toLocaleLowerCase() !== user.fullName.toLocaleLowerCase()) return NextResponse.json({ error: "The signer name must match the authenticated account name." }, { status: 400 });
  const { bookingId } = await params; const db = getDb();
  const [row] = await db.select({ agreement: agreements }).from(agreements).innerJoin(bookings, eq(bookings.id, agreements.bookingId)).where(and(eq(agreements.bookingId, bookingId), eq(bookings.renterId, user.id))).limit(1);
  if (!row?.agreement.unsignedObjectKey || row.agreement.status !== "sent") return NextResponse.json({ error: "Prepare the current agreement before signing." }, { status: 409 });
  try {
    const signedAt = new Date(); const unsigned = await getStoredBytes(row.agreement.unsignedObjectKey); const signature = Buffer.from(input.data.signatureDataUrl.split(",")[1], "base64"); const signed = await applySignatureToPdf(unsigned, signature, user.fullName, signedAt);
    const signatureKey = `signatures/${user.id}/${bookingId}/${signedAt.getTime()}.png`; const signedKey = `agreements/${user.id}/${bookingId}/${row.agreement.templateVersion}-signed.pdf`; const hash = sha256(signed);
    await putPrivateObject(signatureKey, signature, "image/png", { booking: bookingId }); await putPrivateObject(signedKey, signed, "application/pdf", { booking: bookingId, version: row.agreement.templateVersion });
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const [updated] = await db.update(agreements).set({ status: "signed", signedObjectKey: signedKey, signatureObjectKey: signatureKey, documentSha256: hash, signerName: user.fullName, signerUserId: user.id, signerIpHash: privacyHash(ip), signerUserAgent: request.headers.get("user-agent")?.slice(0, 1000), consentText: "I reviewed the displayed agreement and consent to use this electronic signature.", signedAt }).where(and(eq(agreements.id, row.agreement.id), eq(agreements.status, "sent"))).returning();
    if (!updated) return NextResponse.json({ error: "This agreement was already signed in another request." }, { status: 409 });
    await writeAudit(request, { actorUserId: user.id, action: "agreement.signed", entityType: "agreement", entityId: row.agreement.id, after: { bookingId, version: row.agreement.templateVersion, signedAt: signedAt.toISOString(), documentSha256: hash } });
    await Promise.all([createNotification({ userId: user.id, category: "agreement", title: "Agreement signed", message: "Your signed agreement is stored with the booking and is available to download.", href: `/dashboard/renter/bookings/${bookingId}`, entityType: "agreement", entityId: row.agreement.id, dedupeKey: `agreement:${row.agreement.id}:signed` }), notifyRoles(["admin", "super_admin"], { category: "agreement", title: "Customer signed agreement", message: `A renter agreement was signed for booking ${bookingId}.`, href: `/dashboard/admin/bookings/${bookingId}`, entityType: "agreement", entityId: row.agreement.id, dedupeKey: `agreement:${row.agreement.id}:admin-signed` })]);
    return NextResponse.json({ signed: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Agreement signing failed." }, { status: 503 }); }
}
