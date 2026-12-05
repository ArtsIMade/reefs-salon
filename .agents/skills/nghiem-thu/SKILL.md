---
name: nghiem-thu
description: Check the nail polish dropdown, the three-hour color change deadline, and customer contact privacy. Use before accepting a booking change and saving it to GitHub.
---

## Why

Use my checks to decide whether I accept a change to appointment booking.

## Checks

1. Can the customer choose their nail polish color from a dropdown when they book an appointment?
   - **How to check** Run `npm test` and inspect the booking form in `src/client/components/booking-page.tsx` and its dropdown in `src/client/components/nail-polish-select.tsx`.
   - **Pass when** The form offers a polish color dropdown and the selected color is saved with the booking.
2. If the customer chose the wrong color, can they change it up to three hours before their appointment starts?
   - **How to check** Run `npm test` and check the deadline scenarios in `src/server/public-booking.test.ts`.
   - **Pass when** The customer can save another color at least three hours before the appointment starts. Inside the last three hours, the server rejects the change and keeps the saved color.
3. Can only the customer and the page owner see the customer's name and phone number?
   - **How to check** Run `npm test` and check the public booking and private access scenarios in `src/server/public-booking.test.ts`.
   - **Pass when** The customer can see their details using their private booking link and the signed-in owner can see them. Other visitors cannot see those details.

## Report

| # | Check | Result (PASS / NOT YET / ASK) | What I saw |
| --- | --- | --- | --- |
| 1 | Booking dropdown | | |
| 2 | Three-hour deadline | | |
| 3 | Contact privacy | | |

Write “All 3 pass” or “Not yet: <numbers>” and give the smallest next step for each pending check.

## Never

Never change code while checking. Never mark a phone check PASS without the learner's answer.
