# SOURCES: where every borrowed file comes from

| What | From | Commit / date fetched | Licence | Changes |
|---|---|---|---|---|
| The app (server, pages, tests) | [clawnify/OpenSalon](https://github.com/clawnify/OpenSalon) | `9d60440` · 2026-11-29 | MIT (`LICENSE`) | Removed `@clawnify/app` and `@clawnify/db` (no licence, no public repo) → plain Hono + `@hono/zod-openapi` + Cloudflare D1; owner login; Demo banner; nail-salon test data in `migrations/`; `src/salon.json`; tests run on a D1 stand-in; removed Clawnify files and third-party screenshots (`docs/`) |
| `.agents/skills/design-picker/` | [anthropics/skills](https://github.com/anthropics/skills) `skills/frontend-design` | `e4bb5d9` · 2026-11-29 | Apache-2.0 (`.agents/skills/design-picker/LICENSE.txt`) | Rewritten for a class: three options, the learner picks with a reason, contrast check, only the pick is applied |
| `.agents/skills/skill-maker/` | [anthropics/skills](https://github.com/anthropics/skills) `skills/skill-creator` | `e4bb5d9` · 2026-11-29 | Apache-2.0 (`.agents/skills/skill-maker/LICENSE.txt`) | Rewritten for a class: the learner's own 3–5 checks become a skill; no eval tooling |
| `.agents/skills/spec-writer/`, `ux-review/`, `qa-check/`, `ship/`, `AGENTS.md` | written for this class | 2026-11-29 | MIT (`LICENSE`) | — |

Fonts: Inter from Google Fonts (SIL Open Font License), loaded from fonts.googleapis.com.

Type check: `npm run check` (also the first step of `npm test`) type-checks every file in `src/` with zero errors:
`tsconfig.json` for the app (browser pages + Worker), `tsconfig.test.json` for the tests (Node types).
`skipLibCheck: true` (kept from OpenSalon) skips only third-party `.d.ts` files: with it off, every error is inside
`node_modules` (`@cloudflare/workers-types` and the DOM types both declare the same globals; React-typed `.d.ts`
files of `@radix-ui/*`, `lucide-react` and `@hono/zod-openapi`), none in this project's code. `react` imports are
typed as `preact/compat` (tsconfig `paths`, the same mapping Vite uses).
