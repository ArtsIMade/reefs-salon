---
name: qa-check
description: Check that a change really works before it is saved - run the automatic tests, then the learner's own "try to break it" checks and the spec's "Done when" lines. Use when the learner asks "does it work?", "test it", "check my change", or before $ship.
---

# qa-check

## Step 1: the learner's checks
Use the checks the learner wrote in this message (`Break 1: …`, `Works 1: …`, any number), plus the
"Done when" / "How" lines in `SPEC*.md` as the "it works" checks. Run exactly those: never ask for more and
never make up new ones. Only if the learner gave no check at all and there is no spec, ask ONE question:
`Which wrong thing could a customer do? For example: an empty name, a time already taken, a date in the past.`

## Step 2: automatic tests
Run `npm test` (if packages are missing, run `npx -y pnpm@9 install` first). Report
`<pass> passed, <fail> failed`. If one fails: show its name and the one line that failed, explain in plain
words, and propose a fix of the CODE. Never change, skip or delete a test to make it pass.

## Step 3: turn the learner's checks into tests where you can
For each check that the server can answer (for example "a time already taken is refused"), add a test in
the right `*.test.ts` file (`src/server/appointments.test.ts` shows how to call the app), run it, and report
it. Say which checks became tests. Do not change app code in this skill unless the learner says yes to a fix.

## Step 4: checks only the learner can do
For checks that need eyes on a phone (looks, scrolling, the booking showing in the calendar), give the
learner a short numbered list to try on their phone, then ask them to answer `PASS` or what they saw.
Never mark these PASS yourself.

## Report
`# · check · how (test / phone) · PASS / NOT YET · what happened`, then one line:
`Ready to save` (all pass) or `Not yet: <numbers>` and the smallest next step.
