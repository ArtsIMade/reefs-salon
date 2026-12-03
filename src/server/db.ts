/**
 * Tiny helpers over the Cloudflare D1 database (binding `DB` in wrangler.toml).
 * Every request sets the database first (see `useDatabase` in index.ts), then
 * route code calls query / get / run with `?` placeholders.
 */

let current: D1Database | undefined;

export function initDB(db: D1Database): void {
  current = db;
}

function db(): D1Database {
  if (!current) throw new Error("Database not ready: the DB binding is missing (check wrangler.toml)");
  return current;
}

/** All rows of a SELECT. */
export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const result = await db().prepare(sql).bind(...params).all<T>();
  return result.results ?? [];
}

/** The first row of a SELECT, or undefined. */
export async function get<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  const row = await db().prepare(sql).bind(...params).first<T>();
  return row ?? undefined;
}

/** A row that must exist (for example the one just saved). Throws if it is missing. */
export async function getCreated<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T> {
  const row = await get<T>(sql, params);
  if (row === undefined) throw new Error("The saved row could not be read back");
  return row;
}

/** An INSERT / UPDATE / DELETE. `lastInsertRowid` is the new row's id after an INSERT. */
export async function run(sql: string, params: unknown[] = []): Promise<{ changes: number; lastInsertRowid: number }> {
  const result = await db().prepare(sql).bind(...params).run();
  return { changes: result.meta?.changes ?? 0, lastInsertRowid: Number(result.meta?.last_row_id ?? 0) };
}
