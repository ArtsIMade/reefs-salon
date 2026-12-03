---
name: spec-writer
description: Turn the learner's own 5W1H answers (Who, What, When, Where, Why, How) into SPEC.md before any code is written. Use when the learner asks for a new page or feature, pastes a 5W1H, or says "write a spec".
---

# spec-writer

The learner thinks first; you only tidy and ask. The spec is THEIR idea in a clean shape.

## Steps
1. **Read what the learner gave.** Find their answers to the six questions:
   - **Who** uses it (which person, on which device)?
   - **What** do they want to do?
   - **When** do they use it?
   - **Where** (which page / link, phone or laptop)?
   - **Why** does it matter to them?
   - **How** will we know it works (what you see when it is done)?
2. **Never invent an answer.** If one is missing or unclear, ask about it. Rules for asking:
   - at most **3 questions in total**, **one question per message**;
   - each question has 2–3 short choices **plus "your own answer"**, for example
     `Who will use this page? A) customers on their phone  B) the salon owner  C) your own answer`;
   - ask only about the missing W/H. Do not ask about anything the learner already said.
   - If after 3 questions something is still missing, write `(to decide)` in that line of the spec.
3. **Write `SPEC.md`** at the project root (replace an older one only if the learner says so; otherwise
   `SPEC-<short-name>.md`), in the learner's language, using their words:

```
# Spec: <short name>
Who: …
What: …
When: …
Where: …
Why: …
How (done when):
- [ ] … (one checkbox per thing the learner said they will see; each one checkable on a phone or by a test)
Not in this change: … (anything you noticed but the learner did not ask for)
Safety: Demo banner stays · test data only · no health fields · no key in code
```

4. "Done when" comes **only from the learner's How**. You may split one How sentence into 2–3 checkboxes,
   never add a new wish.
5. Show the spec, then ask one question: `Is this right? A) yes, build it  B) change something`.
   Do not write code in this skill.
