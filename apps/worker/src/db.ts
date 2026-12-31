import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "./env.js";
import * as schema from "@tagg/shared/db/schema";

const client = postgres(env.DATABASE_URL, {
  // Worker stays small: a handful of import jobs at most, each opens its own transaction.
  max: 5,
});

export const db = drizzle(client, { schema });
export { schema };
export type DB = typeof db;
