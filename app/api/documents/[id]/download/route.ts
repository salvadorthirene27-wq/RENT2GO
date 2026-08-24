import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { documents } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { presignPrivateDownload } from "@/lib/storage";
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) { const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 }); const { id } = await params; const scope = ["admin", "super_admin"].includes(user.role) ? eq(documents.id, id) : and(eq(documents.id, id), eq(documents.userId, user.id)); const [document] = await getDb().select().from(documents).where(scope).limit(1); if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 }); return NextResponse.redirect(await presignPrivateDownload(document.objectKey, document.originalFileName)); }
