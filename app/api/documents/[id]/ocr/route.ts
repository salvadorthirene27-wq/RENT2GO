import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { documents } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { assessOcrResult, extractDocumentFields } from "@/lib/document-ocr";
import { extractWithOcrSpace } from "@/lib/ocr-space";
import { getStoredBytes } from "@/lib/storage";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!process.env.OCR_SPACE_API_KEY) return NextResponse.json({ error: "OCR.Space is not configured." }, { status: 503 });

  const { id } = await params;
  const roleScope = ["admin", "super_admin"].includes(user.role)
    ? eq(documents.id, id)
    : and(eq(documents.id, id), eq(documents.userId, user.id));
  const [document] = await getDb().select().from(documents).where(roleScope).limit(1);
  if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  try {
    const result = await extractWithOcrSpace({
      bytes: await getStoredBytes(document.objectKey),
      contentType: document.contentType,
      filename: document.originalFileName,
    });
    const fields = extractDocumentFields(result.text, document.type);
    const assessment = assessOcrResult(result.text, null, fields);
    const flags = result.partial ? [...assessment.flags, "partial_provider_result"] : assessment.flags;

    await getDb().update(documents).set({
      status: assessment.readable && !assessment.expired && !result.partial ? "ocr_processed" : "needs_review",
      extractedData: {
        text: result.text,
        fields,
        flags,
        provider: "ocr_space",
        pagesProcessed: result.pagesProcessed,
        processingTimeMs: result.processingTimeMs,
        processedAt: new Date().toISOString(),
      },
      ocrConfidence: null,
      expiresOn: fields.expiryDate || document.expiresOn,
    }).where(eq(documents.id, id));

    await writeAudit(request, {
      actorUserId: user.id,
      action: "document.ocr_processed",
      entityType: "document",
      entityId: id,
      after: { provider: "ocr_space", characters: result.text.length, confidence: null, fields, flags, pagesProcessed: result.pagesProcessed },
    });
    return NextResponse.json({
      extractedText: result.text,
      confidence: null,
      fields,
      flags,
      pagesProcessed: result.pagesProcessed,
      requiresHumanReview: true,
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "OCR could not be completed." }, { status: 502 });
  }
}
