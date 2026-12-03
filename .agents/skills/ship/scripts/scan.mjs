#!/usr/bin/env node
// ship scan: checks ONLY what this change adds (compared with the main branch). No packages needed.
//   node .agents/skills/ship/scripts/scan.mjs            (SHIP_BASE=<commit> to choose the base)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
const SKIP_FILE = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock|LICENSE(\.txt)?)$|\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|zip|pdf|mp4)$/i;

// ── what this change adds ───────────────────────────────────────────
let base = process.env.SHIP_BASE || null, baseName = base;
if (!base && git("rev-parse", "--is-inside-work-tree") === "true") {
  const branch = git("rev-parse", "--abbrev-ref", "HEAD");
  for (const ref of ["origin/main", "origin/master", branch !== "main" ? "main" : null, branch !== "master" ? "master" : null]) {
    if (ref && git("rev-parse", "--verify", "--quiet", ref)) { base = git("merge-base", "HEAD", ref); baseName = ref; break; }
  }
  if (!base && git("rev-parse", "--verify", "--quiet", "HEAD")) { base = "HEAD"; baseName = "the last save point"; }
}
const added = []; // { file, line, text }
const changedFiles = []; // { status, file }
if (base) {
  for (const l of (git("diff", base, "--name-status", "--no-renames") || "").split("\n").filter(Boolean)) {
    const [status, file] = l.split("\t");
    changedFiles.push({ status, file });
  }
  let file = null, lineNo = 0;
  for (const l of (git("diff", base, "--unified=0", "--no-color", "--no-renames") || "").split("\n")) {
    if (l.startsWith("+++ ")) { file = l.slice(6); continue; }
    const hunk = l.match(/^@@ -\S+ \+(\d+)/);
    if (hunk) { lineNo = Number(hunk[1]); continue; }
    if (l.startsWith("+") && file && !SKIP_FILE.test(file)) added.push({ file, line: lineNo++, text: l.slice(1) });
  }
  for (const f of (git("ls-files", "--others", "--exclude-standard") || "").split("\n").filter(Boolean)) {
    changedFiles.push({ status: "A", file: f });
    if (SKIP_FILE.test(f) || !existsSync(join(ROOT, f)) || statSync(join(ROOT, f)).size > 1_000_000) continue;
    readFileSync(join(ROOT, f), "utf8").split("\n").forEach((text, i) => added.push({ file: f, line: i + 1, text }));
  }
} else {
  console.log("Not a git folder: cannot tell what this change adds. Scan skipped (Help: ask your teacher).");
  process.exit(0);
}

const rows = [];
const add = (n, check, hits, extraStop = false) =>
  rows.push({ n, check, stop: hits.length > 0 || extraStop, where: hits.slice(0, 8).join(", ") + (hits.length > 8 ? ` … +${hits.length - 8}` : "") });
const at = (h) => `${h.file}:${h.line}`;

// 1. keys
const KEY = /(sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{30,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[\w-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY|wca_[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{30,})/;
const ASSIGNED = /(password|passwd|secret|token|api[_-]?key)\w*\s*[:=]\s*["'`]?[^"'`\s<>{}()]{8,}/i;
// A made-up password inside a test file (with "test" in it) is fine; a real-looking key never is.
const testValue = (h) => /(\.test\.ts|test-helpers\.ts)$/.test(h.file) && /test|fake|dummy|example|wrong|nope/i.test(h.text);
const keyHits = added.filter((h) => KEY.test(h.text) || (ASSIGNED.test(h.text) && !testValue(h) && !/change-me-please|TYPE-YOUR-OWN-PASSWORD|process\.env|c\.env|env\.|TEST_PASSWORD|example/i.test(h.text)));
const devVars = changedFiles.filter((c) => /(^|\/)\.dev\.vars$|(^|\/)\.env$/.test(c.file)).map((c) => `${c.file} (must never be saved)`);
add(1, "Keys, tokens, passwords", [...keyHits.map(at), ...devVars]);

// 2. emails
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const OK_EMAIL = /@(example\.(com|org|net|test)|users\.noreply\.github\.com)$|^noreply@|^no-reply@/i;
add(2, "Real-looking emails", added.flatMap((h) => (h.text.match(EMAIL) || []).filter((e) => !OK_EMAIL.test(e) && !/\.(png|jpe?g|svg|webp)$/i.test(e)).map((e) => `${at(h)} ${e}`)));

// 3. phones
const PHONE = /(?<![\w#.-])\+?\(?\d[\d ().-]{7,}\d(?![\w-])/g;
add(3, "Real-looking phone numbers", added.flatMap((h) => (h.text.match(PHONE) || [])
  .filter((p) => (p.match(/\d/g) || []).length >= 9 && !/555-?01\d\d/.test(p) && !/^\d{4}-\d{2}-\d{2}/.test(p.trim()) && !/^\d+(\.\d+)+$/.test(p.trim()))
  .map((p) => `${at(h)} ${p.trim()}`)));

// 4. health fields
const HEALTH = /allerg|medical|medication|pregnan|diagnos|health[_ -]?(condition|note|info)|dị ứng|bệnh lý|tiền sử bệnh/i;
add(4, "Health fields", added.filter((h) => /^(migrations|src)\//.test(h.file) && HEALTH.test(h.text)).map(at));

// 5. Demo banner on every page
const htmlFiles = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    if (["node_modules", "dist", ".wrangler", ".git", ".agents"].includes(n)) continue;
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p); else if (n.endsWith(".html")) htmlFiles.push(p);
  }
})(ROOT);
const noBanner = htmlFiles.filter((p) => !/id="demo-banner"[^>]*>Demo — bookings are not real</.test(readFileSync(p, "utf8"))).map((p) => p.slice(ROOT.length + 1));
add(5, "Demo banner on every page", noBanner, htmlFiles.length === 0);

// 6. database change needs a migration
const migDir = join(ROOT, "migrations");
const migrations = existsSync(migDir) ? readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort() : [];
const allSql = migrations.map((f) => readFileSync(join(migDir, f), "utf8")).join("\n");
const columns = {};
for (const m of allSql.matchAll(/CREATE TABLE(?: IF NOT EXISTS)?\s+(\w+)\s*\(([\s\S]*?)\n\);/gi)) {
  columns[m[1].toLowerCase()] = new Set(m[2].split("\n").map((l) => l.trim().split(/\s+/)[0]?.toLowerCase()).filter(Boolean));
}
for (const m of allSql.matchAll(/ALTER TABLE\s+(\w+)\s+ADD(?: COLUMN)?\s+(\w+)/gi)) (columns[m[1].toLowerCase()] ??= new Set()).add(m[2].toLowerCase());
const migHits = [];
for (const c of changedFiles) if (c.file.startsWith("migrations/") && c.status !== "A") migHits.push(`${c.file} (an old migration was ${c.status === "D" ? "deleted" : "edited"}: make a new numbered file instead)`);
const serverAdded = added.filter((h) => /^src\/server\/.*\.ts$/.test(h.file) && !h.file.endsWith(".test.ts"));
for (const h of serverAdded) {
  if (/\b(CREATE|ALTER|DROP)\s+TABLE\b/i.test(h.text)) migHits.push(`${at(h)} (table change in code: put it in a new migration)`);
  const ins = h.text.match(/INSERT INTO\s+(\w+)\s*\(([^)]*)\)/i);
  const upd = h.text.match(/UPDATE\s+(\w+)\s+SET\s+(.*)/i);
  const pairs = ins ? ins[2].split(",").map((s) => [ins[1], s.trim()])
    : upd ? [...upd[2].matchAll(/(\w+)\s*=/g)].map((m) => [upd[1], m[1]]) : [];
  for (const [t, col] of pairs) {
    const known = columns[t.toLowerCase()];
    if (known && col && !known.has(col.toLowerCase())) migHits.push(`${at(h)} (column ${t}.${col} is not in any migration)`);
  }
}
const newMigration = changedFiles.some((c) => c.file.startsWith("migrations/") && c.status === "A");
add(6, "Database change has its migration", migHits);

// 7. emails on save points
const commitEmails = base === "HEAD" ? [] : (git("log", `${base}..HEAD`, "--format=%h %ae %ce") || "").split("\n").filter(Boolean)
  .flatMap((l) => { const [h, a, c] = l.split(" "); return [a, c].filter((e) => e && !OK_EMAIL.test(e)).map((e) => `${h} ${e}`); });
add(7, "Email on this change's save points", [...new Set(commitEmails)]);

console.log(`ship scan · compared with ${baseName} · ${changedFiles.length} changed file(s), ${added.length} added line(s)`);
console.log("| # | check | result | where |\n|---|---|---|---|");
for (const r of rows) console.log(`| ${r.n} | ${r.check} | ${r.stop ? "STOP" : "PASS"} | ${r.where} |`);
if (newMigration || migHits.length) console.log("Backup reminder: this change touches the database.");
console.log(rows.some((r) => r.stop) ? `STOP: fix rows ${rows.filter((r) => r.stop).map((r) => r.n).join(", ")} before saving.` : "Safe to save.");
