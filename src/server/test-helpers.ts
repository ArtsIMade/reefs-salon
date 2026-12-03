// Shared helpers for server tests. Use them in any new *.test.ts file:
//   import { startApp } from "./test-helpers.ts";
//   const { owner, guest, db } = await startApp(t);
//   assert.equal((await owner("GET", "/api/stats")).status, 200);       // signed in as the owner
//   assert.equal((await guest("GET", "/api/public/…")).status, 200);    // a customer, no password
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";

/** The owner password used ONLY in tests (the real one is a Cloudflare secret). */
export const TEST_PASSWORD = "test-owner-password";

/** Every migration in migrations/, in order: the same tables and test data as the real app. */
export const MIGRATIONS = readdirSync(new URL("../../migrations/", import.meta.url))
  .filter((f) => f.endsWith(".sql")).sort()
  .map((f) => readFileSync(new URL(`../../migrations/${f}`, import.meta.url), "utf8"));

/** A stand-in for Cloudflare D1 on top of node:sqlite: prepare/bind/all/first/run and batch. */
export function fakeD1(db: DatabaseSync) {
  const statement = (sql: string, params: any[] = []) => {
    const s = {
      sql,
      bind: (...p: any[]) => statement(sql, p),
      async all() { return { results: db.prepare(sql).all(...params), success: true, meta: {} }; },
      async first(column?: string) {
        const row: any = db.prepare(sql).get(...params) ?? null;
        return column && row ? row[column] : row;
      },
      async run() {
        const r = db.prepare(sql).run(...params);
        return { results: [], success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
      },
      runSync() {
        const prepared = db.prepare(sql);
        if (prepared.columns().length) return { results: prepared.all(...params), success: true, meta: { changes: 0, last_row_id: 0 } };
        const r = prepared.run(...params);
        return { results: [], success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
      },
    };
    return s;
  };
  return {
    prepare: (sql: string) => statement(sql),
    /** Like D1: all statements in one transaction; one fails → none is kept. */
    async batch(statements: ReturnType<typeof statement>[]) {
      db.exec("BEGIN");
      try {
        const out = statements.map((s) => s.runSync());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

let bundle: string | undefined;
let scenario = 0;
/** The real server code, bundled once (with Vite's esbuild) so tests run without Cloudflare. */
async function loadApp() {
  if (!bundle) {
    const require = createRequire(import.meta.url);
    const { build } = createRequire(require.resolve("vite"))("esbuild");
    const result = await build({
      entryPoints: [new URL("./index.ts", import.meta.url).pathname],
      bundle: true, platform: "node", format: "esm", write: false,
    });
    bundle = `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`;
  }
  return (await import(`${bundle}#${scenario++}`)).default;
}

type Call = (method: string, path: string, body?: object) => Promise<{ status: number; body: any }>;

/** A fresh app with a fresh in-memory database (all migrations applied). */
export async function startApp(t: { after: (fn: () => void) => void }, env: Record<string, unknown> = {}) {
  const app = await loadApp();
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("PRAGMA foreign_keys = ON");
  for (const sql of MIGRATIONS) db.exec(sql);
  const fullEnv = { DB: fakeD1(db), OWNER_PASSWORD: TEST_PASSWORD, ...env };
  const request = (cookie: string): Call => async (method, path, body) => {
    const response = await app.request(path, {
      method, headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }, fullEnv);
    const text = await response.text();
    let parsed: any = text;
    try { parsed = JSON.parse(text); } catch { /* not JSON */ }
    return { status: response.status, body: parsed };
  };
  const signIn = await app.request("/api/login", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: TEST_PASSWORD }),
  }, fullEnv);
  const cookie = (signIn.headers.get("set-cookie") || "").split(";")[0];
  return { app, db, env: fullEnv, owner: request(cookie), guest: request("") };
}
