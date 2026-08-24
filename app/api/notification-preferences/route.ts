import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/db";
import { notificationPreferences } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

const categories = ["booking", "document", "payment", "agreement", "withdrawal", "security"] as const;
const schema = z.object({ emailEnabled: z.boolean(), emailCategories: z.array(z.enum(categories)) });

export async function PATCH(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: "Invalid notification preferences." }, { status: 400 });
  const selected = Array.from(new Set([...input.data.emailCategories, "security"]));
  await getDb().insert(notificationPreferences).values({ userId: user.id, emailEnabled: input.data.emailEnabled, emailCategories: selected }).onConflictDoUpdate({ target: notificationPreferences.userId, set: { emailEnabled: input.data.emailEnabled, emailCategories: selected, updatedAt: new Date() } });
  await writeAudit(request, { actorUserId: user.id, action: "notifications.preferences_updated", entityType: "user", entityId: user.id, after: { ...input.data, emailCategories: selected } });
  return NextResponse.json({ saved: true });
}

\n