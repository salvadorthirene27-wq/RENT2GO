import { NextResponse } from "next/server";

import { getStoredObject } from "@/lib/storage";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key: segments } = await params;
  const key = segments.map(decodeURIComponent).join("/");
  if (!/^(vehicle|tour)\/[0-9a-f-]{36}\/[0-9]{4}-[0-9]{2}-[0-9]{2}\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(key)) return NextResponse.json({ error: "Invalid catalog image path." }, { status: 400 });
  try {
    const object = await getStoredObject(key);
    const body = new Uint8Array(object.bytes).buffer as ArrayBuffer;
    return new Response(body, { headers: { "Content-Type": object.contentType, "Content-Length": String(object.contentLength || object.bytes.byteLength), "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400", ...(object.etag ? { ETag: object.etag } : {}) } });
  } catch { return NextResponse.json({ error: "Catalog image not found." }, { status: 404 }); }
}
