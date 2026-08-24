import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let database: NeonHttpDatabase<typeof schema> | undefined;

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("Neon PostgreSQL is not configured. Add DATABASE_URL in the deployment environment.");
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb() {
  if (database) return database;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new DatabaseNotConfiguredError();
  database = drizzle(neon(connectionString), { schema });
  return database;
}

export async function checkDatabaseConnection() {
  if (!isDatabaseConfigured()) return { configured: false, reachable: false, detail: "DATABASE_URL is missing" };
  try {
    const sql = neon(process.env.DATABASE_URL!);
    await sql`select 1 as ok`;
    return { configured: true, reachable: true, detail: "Neon connection succeeded" };
  } catch (error) {
    return {
      configured: true,
      reachable: false,
      detail: error instanceof Error ? error.message : "Neon connection failed",
    };
  }
}
