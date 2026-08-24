import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const sql = neon(process.env.DATABASE_URL);
const migrations = [
  { file: new URL("../db/migrations/0004_notifications_security.sql", import.meta.url), createdAt: 1787332000000 },
  { file: new URL("../db/migrations/0005_completion_operations.sql", import.meta.url), createdAt: 1787520000000 },
  { file: new URL("../db/migrations/0006_manual_gcash_receipts.sql", import.meta.url), createdAt: 1787600000000 },
];

for (const migration of migrations) {
  const content = await readFile(migration.file, "utf8");
  const existing = await sql`select id from drizzle.__drizzle_migrations where created_at = ${migration.createdAt} limit 1`;
  if (existing.length) { console.log(`Migration ${migration.createdAt} already recorded.`); continue; }
  const statements = content.split("--> statement-breakpoint").map((value) => value.trim()).filter(Boolean);
  for (const statement of statements) await sql.query(statement, []);
  const hash = createHash("sha256").update(content).digest("hex");
  await sql`insert into drizzle.__drizzle_migrations (hash, created_at) values (${hash}, ${migration.createdAt})`;
  console.log(`Applied and recorded migration ${migration.createdAt} (${statements.length} statements).`);
}
