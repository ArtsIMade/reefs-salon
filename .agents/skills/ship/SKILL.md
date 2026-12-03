---
name: ship
description: Safety scan before a change is saved to GitHub (and so published by Cloudflare) - checks only what this change adds for keys, real emails and phones, the Demo banner, a missing migration, and reminds about a backup; at the end of class writes the showcase README. Use when the learner says "ship", "save it", "publish", "push", "make a pull request" or "write my README".
---

# ship

## Part A: the safety scan (every time)
1. Run `node .agents/skills/ship/scripts/scan.mjs`. It looks **only at what this change adds** (new or
   changed lines and new files compared with the main branch), never at the starter's own files, and prints
   one row per check:
   1. keys, tokens and passwords (and `.dev.vars` being saved);
   2. real-looking emails (allowed: `@example.com`, `@example.test`, GitHub `noreply` emails);
   3. real-looking phone numbers (allowed: `555-01xx`);
   4. health fields (allergy, medical, pregnancy…);
   5. the Demo banner on every page;
   6. database change without a new file in `migrations/`, or an old migration edited;
   7. the email on the save points (commits) of this change.
2. Run the tests: `npm test`. All must pass.
3. If every row is PASS: say `Safe to save` and what will happen next in one line ("When you merge, Cloudflare
   publishes it in about a minute; open your link on your phone to check").
4. If a row is STOP: explain it in one plain sentence, say the smallest fix, and offer to do it. Do not save.
   For row 7 (a real email on a save point): rewriting save points needs the **teacher's** yes, not only the
   learner's. Stop and say: "Your email is on a save point. Ask your teacher in the teacher chat, then send me:
   `My teacher approved this: <what the teacher said>`." Change nothing until the learner sends that line.
   Then the learner turns on GitHub → Settings → Emails → "Keep my email addresses private" (if not on yet),
   and you change the author AND committer email of this change's save points to their
   `@users.noreply.github.com` address (never a force push of the main branch), and run the scan again.
   If you cannot, write `Help:` + one line for the teacher.
5. **Backup reminder** (when row 6 says the change touches the database): one line: "This changes your
   database. Your test bookings stay, but if you have bookings you want to keep, ask your teacher about a
   backup before you merge."
6. Never type git commands for the learner to run (class rule). Do the saving yourself if the tool lets you,
   or tell the learner which button to press in their tool (for example "Create PR", then "Merge" on GitHub).

## Part B: the showcase README (when the learner asks, usually at the end of class)
Ask for anything missing, one question at a time (at most 3): the live link, one sentence about the salon,
what they are proud of. Then rewrite the top of `README.md` (keep the "Credits and licences" section and
the Deploy button section at the bottom):
```
# <Salon name>
<about sentence>
**Live demo:** <link>   (Demo — bookings are not real)
## What I built
- <3–5 bullets in the learner's words: the booking page, their look and why, their own skill if any…>
## How I check a change            (only if the learner has their own check skill; else leave this section out)
- <their skill name and its checks, short>
## Built with
Codex (AI agent) · Cloudflare Workers + D1 · based on OpenSalon (MIT)
```
No real email, phone, school or home address of anyone in the README. Then run Part A again.
