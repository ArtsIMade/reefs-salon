---
name: design-picker
description: Offer 3 different looks for the salon app from its name, about sentence and the learner's vibe words, show them side by side, and apply only the one the learner picks (with their reason). Use when the learner asks to change the look, colours, font or style of the app.
---

# design-picker

Based on the `frontend-design` skill by Anthropic (Apache-2.0, see `LICENSE.txt` and `SOURCES.md`), cut down
and changed for a class: three options, the learner chooses, nothing applied before the choice.

## Inputs
- The salon **name** and **about** sentence from `src/salon.json`.
- The learner's **vibe**: 1–3 words (for example "calm, natural", "bold, fun", "luxury"). If missing, ask
  one question: `Which feeling should your salon have? A) calm and clean  B) bold and playful
  C) elegant and luxury  D) your own words`.
- Who the customers are, if `SPEC*.md` says it (use its Who / Where).

## Step 1: make 3 options (no app files changed yet)
Each option is a small design plan grounded in THIS salon (nails, hands, colour, care), not a generic
template:
- a name (2–3 words) and one sentence of personality;
- colours: 4–5 named hex values (background, text, primary button, button text, accent);
- one font from Google Fonts for headings and one for text (or one family for both);
- one "memorable thing" (for example rounded pill buttons, a soft colour band behind the salon name).
Make the three really different from each other. Avoid the look every AI makes by default: a cream
background with a terracotta accent, near-black with one neon colour, ALL-CAPS labels above every heading,
identical cards with the same grey shadow.

Check before showing: in every option the primary button text on the primary colour, and the body text on
the background, have a contrast of **at least 4.5:1**. Run
`node .agents/skills/ux-review/scripts/ux-check.mjs --contrast "<text hex>" "<background hex>"` for each pair
and write the numbers next to the option. Fix an option that is below 4.5 before showing it.

## Step 2: show them
Write `public/design-options.html`: one page, the three options side by side on a laptop and stacked on a
phone, each drawn as a mini phone screen of the salon (the salon name, the about sentence, two services with
prices, one "Book" button) in that option's colours and fonts. The page must start with
`<div id="demo-banner" role="note">Demo — bookings are not real</div>` (class rule).
If you can take screenshots in this tool, take one of the page and show it. In chat, describe each option in
2 lines (colours by name, font, the memorable thing, the contrast numbers) and tell the learner where to see
the page: `http://localhost:8787/design-options.html` when the app runs on this computer, or the same path on
their live link after this change is saved.

Then ask: `Which one do you pick, and why? (one sentence: "I pick B because my customers …")`.
Wait for the answer. A pick without a reason → ask for the reason once.

## Step 3: apply only the pick
- Change the colour tokens in `:root` of `src/client/styles.css` (`--primary`, `--primary-foreground`,
  `--ring`, `--sidebar-primary`, `--sidebar-ring`, and `--background` / `--foreground` if the option changes
  them). Keep every other rule.
- Load the chosen Google Font in `index.html` and use it in `src/client/styles.css`.
- Set `--muted-foreground` (small grey text) to a colour that fits the option, then run
  `node .agents/skills/ux-review/scripts/ux-check.mjs`: EVERY contrast row (grey text and the Demo banner
  included) must be 4.5 or more. Darken the text colour until it is, and say which numbers you fixed.
- Delete `public/design-options.html`.
- Add the learner's reason as one line at the top of `src/client/styles.css`:
  `/* Look: <option name>. Picked because: <learner's reason> */`
- Run the tests (`npm test`). Then say what changed and how to see it.
