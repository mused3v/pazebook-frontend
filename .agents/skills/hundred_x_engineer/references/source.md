# Source and attribution

- Upstream: DeadInternetStudios/100x-engineer-skill, version 0.1.1, MIT licence, https://github.com/DeadInternetStudios/100x-engineer-skill

- Upstream credit: built from Cursor pstack by Lauren Tan, MIT licence, pinned commit bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7

- Adapted on 2026-11-29 at the user's request. Kept: the six properties, the checker ladder and level grading, the fail first rule, the ledger with hash based staleness, waivers, seams and system rows, the second model review, and the evidence gated finish.

- Dropped: the upstream Node CLI, its installers for Claude Code, Cursor and Codex, the Playwright screenshot matrix, the overnight watchdog, the bakeoff self test, and the companion unslop-text skill. Muse native tools cover the useful parts here.

- Tested: scripts/ledger.py ran a full cycle on a scratch tip splitter on 2026-11-29. A green run without a red file reported unproven, a planted defect was caught and recorded, the row then held, a later code change marked it stale, and a run plus sync restored it to holds.
