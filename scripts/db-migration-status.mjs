import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const sql = neon(process.env.DATABASE_URL);
const table = await sql`select to_regclass('drizzle.__drizzle_migrations') as name`;
if (!table[0]?.name) { console.log("Drizzle migration table is not present."); process.exit(0); }
const rows = await sql`select id, created_at from drizzle.__drizzle_migrations order by id`;
console.log(JSON.stringify(rows, null, 2));
