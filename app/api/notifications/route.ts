import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { notifications } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

const schema = z.object({ id: z.uuid().optional(), all: z.boolean().optional() }).refine((value) => value.id || value.all, "Choose a notification or all notifications.");

export async function PATCH(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Invalid notification selection." }, { status: 400 });
  const scope = input.data.all ? and(eq(notifications.userId, user.id), isNull(notifications.readAt)) : and(eq(notifications.id, input.data.id!), eq(notifications.userId, user.id));
  await getDb().update(notifications).set({ readAt: new Date() }).where(scope);
  return NextResponse.json({ updated: true });
}
