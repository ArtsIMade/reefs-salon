---
name: skill-maker
description: Help the learner turn their OWN acceptance checks (the 3 to 5 things they check before they accept a change) into a reusable skill in .agents/skills/. Use when the learner says "make my skill", "turn my questions into a skill", "nghiệm thu", or pastes a list of checks they want to reuse.
---

# skill-maker

Based on the `skill-creator` skill by Anthropic (Apache-2.0, see `LICENSE.txt` and `SOURCES.md`), cut down
for a class: the learner writes the checks, you only shape them into a skill.

## What the learner gives
Their 3 to 5 acceptance checks (numbered) and usually a `Name:` line: the things THEY look at before they say "yes, this change is done"
(for example "Does the booking show in the calendar?", "Can I finish a booking with one thumb?").
They may also give a 5W1H for the skill: Who uses it, What it checks, When to run it, Where (phone /
laptop / files), Why, How we know it passed.

## Rules
1. **Never write the checks for the learner, and never add one.** 3, 4 or 5 checks are all fine: use
   exactly the ones they wrote. Only if they gave fewer than 3, ask for one more at a time (at most 2
   questions), each with 2–3 example ideas plus "your own check". Examples are ideas, not answers.
2. Keep their words. You may fix spelling and make each question checkable (yes / no, or a number), and say
   what you changed.
3. Each check says **how** it is checked: by a test (`npm test`), by reading files (say which), or
   by the learner on their phone (the skill then asks the learner and waits for the answer).
   Never pretend to have looked at a phone.

## Make the skill
- Folder: `.agents/skills/<name>/SKILL.md`. Name: take it from the learner's `Name:` line, in
  lowercase-with-dashes (for example `Name: nghiem-thu` → `nghiem-thu`, in every language). Only if there
  is no `Name:` line, ask one question: `What should your skill be called? A) nghiem-thu  B) your own name`.
- Frontmatter:
  ```
  ---
  name: <name>
  description: <one sentence: what it checks> Use when <when the learner said they would run it>, before saving a change to GitHub.
  ---
  ```
- Body, in the learner's language:
  - `## Why` – the learner's Why in one line;
  - `## Checks` – the learner's checks (3 to 5), numbered, each with **How to check** and **Pass when**;
  - `## Report` – a table `# · check · result (PASS / NOT YET / ASK) · what I saw`, then one line:
    `All <n> pass` or `Not yet: <numbers>` with the smallest next step for each.
  - `## Never` – never change code while checking; never mark a phone check PASS without the learner's answer.
- Keep it under 60 lines. No scripts unless the learner asks.
- **Saving it needs the learner's OK.** AI tools protect the `.agents/` folder, so writing there asks for
  permission. Before you write, tell the learner in one line: "Your tool will ask to let me write in
  .agents/skills: approve it." If it is still refused, save the same file as
  `skill-draft/<name>/SKILL.md` inside the project (never outside the project, never in /tmp) and write one
  `Help:` line for the teacher.

## Then
Show the skill, and run it once on the current app so the learner sees their own report. Ask:
`Do you want to change any check? A) no, keep it  B) yes, change check #…`.
