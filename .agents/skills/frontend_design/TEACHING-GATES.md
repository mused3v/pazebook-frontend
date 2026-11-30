# Teaching gates — Chain's rules for Muse's frontend work

Status: DRAFT, prepared 2026-11-30 00:30 +06. Not applied yet.
Apply by appending the "Gates" section to `SKILL.md` under "The MuseTrade
standard", and keeping the rejection log at the bottom of this file.

Why this exists: Chain asked (2026-11-30) how to teach Muse to write code the
way he wants, as professional as MuseTrade. His corrections kept repeating
("too messy", "still looks the same", "your coding design is too bad") because
the rules were guidance, not gates. A gate is pass/fail: if a gate fails, the
build does not ship, no matter how finished it looks.

## Gates (all five must pass before any frontend screen is called done)

### Gate 1 — Visible difference ("still looks the same")
Before claiming a redesign, screenshot the OLD screen and the NEW screen side
by side. If a stranger could not tell them apart in 3 seconds, it is not a
redesign — rework the structure, do not reshuffle the same cards.
*Born from:* "the redesign still looks the same as before" (2026-11-29).

### Gate 2 — One screen, one verdict
Rebuild ONE screen per pass. The owner judges that screen alone before the
same style is rolled anywhere else. Never redesign several pages in one pass.
*Born from:* the dashboard-first rule (2026-11-29) and the Antigravity move
(2026-11-30).

### Gate 3 — Proof before "done"
Every frontend delivery carries proof, or it is not delivered:
- a screenshot of the REAL published build (not a test page),
- at desktop width AND at 390px mobile width,
- plus the result of the 6-point MuseTrade critique checklist.
No screenshots, no "done". A fix is only fixed when reproduced the way the
owner hits it, in the actual published build.
*Born from:* a fix that passed its own test while the owner's screen still
showed it broken (2026-11-29), and the live-404 caught after a "verified"
claim (2026-11-26).

### Gate 4 — Every "no" becomes a rule the same day
When the owner rejects a look, the rejection is written into the rejection log
below THAT DAY as: date, his exact words, the rule it became. A fix without a
new rule is not finished. Never let the same mistake return wearing a
different page.
*Born from:* the same complaints recurring across HealthVerse, the dashboard
and Teach (2026-11-25 → 2026-11-30).

### Gate 5 — His verdict phrases are the test
Before delivering, read the five phrases below and ask honestly: could this
build earn any of them?
- "too messy" · "still looks the same" · "your coding design is too bad"
- "very dazzy" · "kiddy"
If the answer is yes for any of them, do not deliver it. Fix first.

## Rejection log (start here; add to it, never delete)

| Date | His exact words | Rule it became |
|---|---|---|
| 2026-11-25 | "very dazzy" / "kiddy" | Professional, simple, aesthetic — never kiddy/cartoonish, never busy collages. MuseTrade is the benchmark. |
| 2026-11-29 | "too messy" (dashboard) | One panel, hairline rows — never a card inside a card. Density from data, not decoration. |
| 2026-11-29 | "still looks the same" (redesign) | Gate 1 — visible difference, old-vs-new screenshots. |
| 2026-11-30 00:09 | "your coding design is too bad" | Gates 2–5 — one screen at a time, proof before "done", every "no" becomes a rule. |

## How the gates are used
- Read this file at the start of every frontend build, alongside SKILL.md.
- A build that fails any gate is reworked, not explained.
- When a new rejection arrives, add its row to the log first, then fix.
