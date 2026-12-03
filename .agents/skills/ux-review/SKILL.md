---
name: ux-review
description: Review how easy the salon app is to use on a phone, with numbers from the files (contrast, tap size, image size, alt text, taps to finish a booking) and the learner's own Who/Where. Use when the learner asks "is it easy to use?", "check the UX", "review my page", or after a new page is built.
---

# ux-review

Every check runs on the files, so you always have a real answer, even without a screenshot.
"All pass" with numbers is a good answer; never invent a problem you cannot point to.

## Step 1: who and where
Read `SPEC*.md` for **Who** and **Where** (for example "customers, on their phone, while on the bus").
If there is no spec, ask one question: `Who will use this page, on what? A) customers on their phone
B) the owner on a laptop  C) your own answer`. Use the answer to judge every check below.

## Step 2: run the file checks
Run `node .agents/skills/ux-review/scripts/ux-check.mjs` (add `--page <file>` to look at one page, for
example `--page src/client/components/book-page.tsx`). It prints:
1. **Contrast** of each colour pair (button text on button, text on background, the Demo banner) as a
   number. Pass: **4.5 or more** (3 or more for big headings).
2. **Tap size**: buttons and links that may be smaller than **44 px** (file:line). Pass: none.
3. **Images over 200 KB** in `public/` and `src/` (slow on phone data). Pass: none.
4. **Images without alt text** (file:line). Pass: none.
5. **Form fields without a label** (file:line). Pass: none.

## Step 3: taps to finish a booking
Read the booking page code (or the page the learner names) and count the taps a customer needs from
opening the link to seeing the confirmation: each choice, each field, each button. Write them as a list
(`1. tap a service, 2. tap a time, …`) and the total. Pass: the learner's own target if the spec has one,
else **8 taps or fewer**. If there is no booking page yet, say so and skip this check.

## Step 4: one thing only the learner can see
Ask the learner one question about the real phone: `On your phone, how far do you scroll before you see
the first thing to tap? A) no scroll  B) one swipe  C) more`. Wait for the answer; never guess it.

## Report
A table: `# · check · number · PASS / NOT YET · file:line`. Then at most 3 fixes, smallest first, each in one
line, linked to the Who/Where ("Customers on a bus use one thumb, so …"). Do not change any file in this
skill: the learner chooses which fix to ask for next.
