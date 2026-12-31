/**
 * Insert rows, or update the ones that are already there.
 *
 * The app's tables are views over Strapi's (see cms/src/storage), and Postgres
 * has no ON CONFLICT for those, so this looks each row up by its key first. The
 * unique keys are still enforced: if another write gets in between, the insert
 * is undone and the row is looked up again.
 */
import { and, eq, getTableColumns, type SQL } from "drizzle-orm";
import type { PgColumn, PgDatabase, PgTable } from "drizzle-orm/pg-core";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = PgDatabase<any, any, any>;

type SetValues<T extends PgTable> = { [K in keyof T["$inferInsert"]]?: T["$inferInsert"][K] | SQL };

export interface UpsertOptions<T extends PgTable> {
  /** The unique column or columns that identify a row. */
  target: PgColumn | PgColumn[];
  /** What to change on a row that exists. Leave out to keep it as it is. */
  set?: SetValues<T>;
}

const isUniqueViolation = (err: unknown): boolean => {
  const e = err as { code?: string; cause?: { code?: string } };
  return (e.code ?? e.cause?.code) === "23505";
};

/** The rows inserted or updated, in order. Existing rows left alone (no `set`) aren't returned. */
export async function upsert<T extends PgTable>(
  db: Db,
  table: T,
  values: T["$inferInsert"] | T["$inferInsert"][],
  { target, set }: UpsertOptions<T>,
): Promise<(T["$inferSelect"] & { created: boolean })[]> {
  const columns = Object.entries(getTableColumns(table));
  const keys = [target].flat().map((column) => ({ column, name: columns.find(([, c]) => c === column)![0] }));
  const out: (T["$inferSelect"] & { created: boolean })[] = [];

  for (const row of [values].flat() as Record<string, unknown>[]) {
    const where = and(...keys.map(({ column, name }) => eq(column, row[name])));
    for (let attempt = 0; ; attempt++) {
      const [existing] = await db.select().from(table as PgTable).where(where).limit(1);
      if (existing) {
        if (set) {
          const [updated] = (await db.update(table).set(set as never).where(where).returning()) as T["$inferSelect"][];
          if (!updated) continue; // deleted meanwhile
          out.push({ ...updated, created: false });
        }
        break;
      }
      try {
        // A savepoint when already in a transaction, so a clash doesn't abort it.
        const [inserted] = (await db.transaction((tx) => tx.insert(table).values(row as never).returning())) as T["$inferSelect"][];
        out.push({ ...inserted!, created: true });
        break;
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        // Like ON CONFLICT DO NOTHING, a clash on any key (say, a second headliner) skips the row.
        if (!set) break;
        if (attempt >= 2) throw err;
      }
    }
  }
  return out;
}
