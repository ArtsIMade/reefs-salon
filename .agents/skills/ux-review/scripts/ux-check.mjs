#!/usr/bin/env node
// ux-check: the file checks of $ux-review, with numbers. No packages needed.
//   node .agents/skills/ux-review/scripts/ux-check.mjs                 (whole app)
//   node .agents/skills/ux-review/scripts/ux-check.mjs --page <file>   (one page)
//   node .agents/skills/ux-review/scripts/ux-check.mjs --contrast "#ffffff" "#db2777"
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const args = process.argv.slice(2);

// ── colours ──────────────────────────────────────────────────────────
function hexToLinear(hex) {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return n.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
}
function oklchToLinear(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.min(1, Math.max(0, c)));
}
function toLinear(value) {
  const v = value.trim().toLowerCase();
  if (v.startsWith("#")) return hexToLinear(v);
  const ok = v.match(/oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/);
  if (ok) return oklchToLinear(Number(ok[1]) / (ok[2] ? 100 : 1), Number(ok[3]), Number(ok[4]));
  const rgb = v.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/);
  if (rgb) return hexToLinear("#" + [rgb[1], rgb[2], rgb[3]].map((x) => Number(x).toString(16).padStart(2, "0")).join(""));
  const named = { white: "#ffffff", black: "#000000" }[v];
  if (named) return hexToLinear(named);
  return null;
}
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
export function contrast(fg, bg) {
  const a = toLinear(fg), b = toLinear(bg);
  if (!a || !b) return null;
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

if (args[0] === "--contrast") {
  const c = contrast(args[1], args[2]);
  console.log(c === null ? "Cannot read those colours" : `Contrast ${args[1]} on ${args[2]}: ${c} (${c >= 4.5 ? "PASS" : c >= 3 ? "PASS for big headings only" : "NOT YET"})`);
  process.exit(0);
}

// ── files ────────────────────────────────────────────────────────────
const SKIP = new Set(["node_modules", "dist", ".wrangler", ".git", ".agents"]);
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const rel = (p) => relative(ROOT, p);
const pageIdx = args.indexOf("--page");
const pages = pageIdx >= 0 ? [join(ROOT, args[pageIdx + 1])]
  : walk(join(ROOT, "src/client")).filter((f) => /\.(tsx|html)$/.test(f) && !f.includes("/components/ui/"))
    .concat(walk(ROOT).filter((f) => f.endsWith(".html") && !f.includes("/src/")));
const results = [];
const row = (n, check, number, pass, where = "") => results.push({ n, check, number, pass, where });

// 1. contrast
const css = existsSync(join(ROOT, "src/client/styles.css")) ? readFileSync(join(ROOT, "src/client/styles.css"), "utf8") : "";
const rootBlock = css.match(/:root\s*{([^}]*)}/)?.[1] ?? "";
const tokens = Object.fromEntries([...rootBlock.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
const pairs = [
  ["primary-foreground", "primary", "button text on button"],
  ["foreground", "background", "text on page"],
  ["muted-foreground", "background", "grey small text on page"],
  ["sidebar-foreground", "sidebar", "menu text"],
  ["destructive-foreground", "destructive", "red button text"],
];
for (const [fg, bg, label] of pairs) {
  if (!tokens[fg] || !tokens[bg]) continue;
  const c = contrast(tokens[fg], tokens[bg]);
  row(1, `Contrast: ${label}`, c ?? "?", c !== null && c >= 4.5, "src/client/styles.css");
}
const html = existsSync(join(ROOT, "index.html")) ? readFileSync(join(ROOT, "index.html"), "utf8") : "";
const bannerCss = html.match(/#demo-banner\s*{([^}]*)}/)?.[1] ?? "";
const bColor = bannerCss.match(/[^-]color:\s*([^;]+);/)?.[1], bBg = bannerCss.match(/background(?:-color)?:\s*([^;]+);/)?.[1];
if (bColor && bBg) {
  const c = contrast(bColor, bBg);
  row(1, "Contrast: Demo banner", c ?? "?", c !== null && c >= 4.5, "index.html");
}

// 2–5. tags in pages
const BIG = /\b(min-h-11|min-h-12|min-h-14|min-h-\[44px\]|min-h-\[48px\]|h-11|h-12|h-14|h-16|py-3|py-3\.5|py-4|p-3|p-4|p-5)\b/;
const small = [], noAlt = [], noLabel = [];
// Read JSX/HTML opening tags whole: braces and quotes may hold ">" (for example `onClick={() => x > 1}`).
function tags(text, names) {
  const out = [];
  const re = new RegExp(`<(${names})\\b`, "g");
  for (let m; (m = re.exec(text)); ) {
    let i = m.index + m[0].length, depth = 0, quote = null;
    for (; i < text.length; i++) {
      const ch = text[i];
      if (quote) { if (ch === quote) quote = null; continue; }
      if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "{") depth++;
      else if (ch === "}") depth--;
      else if (ch === ">" && depth === 0) break;
    }
    out.push({ tag: m[1], attrs: text.slice(m.index + m[0].length, i), index: m.index });
  }
  return out;
}
const insideLabel = (text, index) => {
  const before = text.slice(0, index);
  const open = Math.max(before.lastIndexOf("<label"), before.lastIndexOf("<Label"));
  const close = Math.max(before.lastIndexOf("</label>"), before.lastIndexOf("</Label>"));
  return open > close;
};
for (const file of pages) {
  if (!existsSync(file)) { console.log(`No such page: ${rel(file)}`); continue; }
  const text = readFileSync(file, "utf8");
  const lineOf = (i) => text.slice(0, i).split("\n").length;
  for (const { tag, attrs, index } of tags(text, "button|Button|a|SelectTrigger|input|Input|select")) {
    if (/type="hidden"|sr-only/.test(attrs)) continue;
    // className={field} → read `const field = "…"` from the same file
    const named = attrs.match(/className=\{\s*(\w+)\s*\}/)?.[1];
    const resolved = named ? (text.match(new RegExp("(?:const|let)\\s+" + named + "\\s*=\\s*[\"'`]([^\"'`]*)"))?.[1] ?? "") : "";
    if (BIG.test(attrs) || BIG.test(resolved) || /size="lg"/.test(attrs)) continue;
    if (tag === "a" && !/className=/.test(attrs)) continue; // plain text link inside a sentence
    small.push(`${rel(file)}:${lineOf(index)} <${tag}>`);
  }
  for (const { attrs, index } of tags(text, "img")) if (!/\balt=/.test(attrs)) noAlt.push(`${rel(file)}:${lineOf(index)}`);
  for (const { attrs, index } of tags(text, "input|Input|textarea|Textarea|select|SelectTrigger")) {
    if (/type="(hidden|submit|button)"|aria-label=|aria-labelledby=/.test(attrs)) continue;
    if (insideLabel(text, index)) continue;
    const id = attrs.match(/\bid=["{]+([^"}]+)/)?.[1];
    if (id && new RegExp(`(htmlFor|for)=["{]+${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(text)) continue;
    noLabel.push(`${rel(file)}:${lineOf(index)}`);
  }
}
row(2, "Tap size: buttons/links maybe under 44 px", small.length, small.length === 0, small.slice(0, 12).join(", ") + (small.length > 12 ? ` … +${small.length - 12} more` : ""));
const bigImages = walk(join(ROOT, "public")).concat(walk(join(ROOT, "src")))
  .filter((f) => /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(f) && statSync(f).size > 200 * 1024)
  .map((f) => `${rel(f)} (${Math.round(statSync(f).size / 1024)} KB)`);
row(3, "Images over 200 KB", bigImages.length, bigImages.length === 0, bigImages.join(", "));
row(4, "Images without alt text", noAlt.length, noAlt.length === 0, noAlt.join(", "));
row(5, "Form fields without a label", noLabel.length, noLabel.length === 0, noLabel.slice(0, 12).join(", "));

console.log(`ux-check · ${pages.length} page file(s)${pageIdx >= 0 ? "" : " (whole app)"}`);
console.log("| # | check | number | result | where |\n|---|---|---|---|---|");
for (const r of results) console.log(`| ${r.n} | ${r.check} | ${r.number} | ${r.pass ? "PASS" : "NOT YET"} | ${r.where} |`);
console.log(results.every((r) => r.pass) ? "All file checks pass." : `Not yet: ${[...new Set(results.filter((r) => !r.pass).map((r) => r.n))].join(", ")}`);
