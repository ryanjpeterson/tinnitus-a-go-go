import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../lib/env.js";
import * as schema from "@tagg/shared/db/schema";

export const client = postgres(env.DATABASE_URL, {
  max: 10,
});

export const db = drizzle(client, { schema });
export { schema };
export type DB = typeof db;
