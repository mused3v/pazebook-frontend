# 100x Engineer (Muse adaptation)

Adapted for Muse from DeadInternetStudios/100x-engineer-skill (MIT, v0.1.1), which itself builds on Cursor pstack by Lauren Tan (MIT). This adaptation keeps the verification core and drops the upstream CLI, its Claude Code, Cursor and Codex installers, and its overnight and bakeoff machinery. Muse native tools do those jobs here.

Use this skill when the user says 100x, asks for a build worth keeping rather than a demo, or asks to change logic where a silent break would cost money, trust, health or security. Do not use it for a quick answer, a one line fix with no logic, or a mockup the user only wants to look at. When the user says no verification in the brief, skip the property work and say plainly in the final report that nothing was verified.

## Write the brief before building

- Restate the brief as a full prompt before any code, covering the goal, the rules, the riskiest unknown, and how each ask will be checked.

- Name the moment in one sentence, meaning the one experience that makes the user want this, and let every later choice serve it.

- Name the riskiest assumption and test it first with the smallest real slice, before building the rest around it.

- Record the plan with `todo.write`, with one item per block plus a review item and a finish item, and keep exactly one item in progress.

- Ask one short question with your best guess attached when the brief has two readings that would build different things, and build nothing until the user answers. Decide cheap and reversible choices yourself and log them in the project notes.

## Cut the work into blocks and state six properties

- Cut the system into small blocks, where each block is a piece with a clear contract stating what it needs and what it guarantees.

- Pull logic out of screen code, route handlers and glue into plain functions of their inputs first, because a block you cannot state is a block you cannot check.

- For each block, write one plain sentence for each of the six properties, and write each sentence so it can be false.

  - State, what can exist, meaning the shape of the data and the values each field may take.
  - Transitions, how it can change, meaning each step that moves it.
  - Preconditions, when a step is allowed.
  - Postconditions, what is true after a step and what the step leaves alone.
  - Invariants, what always holds in every reachable state.
  - Liveness, what must eventually happen and the assumptions that needs.

- Reject vague properties. Money is handled correctly is not a property. Refunded never exceeds paid, and paid never exceeds the total, is a property.

- Give code with nothing to state, such as layout, copy and glue, a waiver with a written reason in the ledger, so a later run does not ask again.

- Check the seams between blocks as their own property, because what one block guarantees has to meet what the next block requires, and checked blocks alone do not prove the seams.

## Check each property at its true level

- Pick the cheapest checker that can actually fail, in this order, and stop at the first that fits.

  - An exhaustive state check over a small model that calls the real functions, when the state space can be enumerated.
  - Property based or example tests over the real functions, when the input range is too large to enumerate.
  - A model checker or prover already used in the repo, when ordering across actors or proof at every size is the real risk.
  - Sampled checks with real inputs from the code, when nothing stronger fits, and label them sampled.

- Grade every result honestly as exhaustive, bounded or sampled, following the same discipline the user set for Trisduction and the MedGemma gates. Never call a bounded or sampled check verified, and always state what the model left out, such as concurrency, the clock or the network.

- Make each property fail once before it counts. Plant one defect in a throwaway copy of the covered code, such as removing a guard, reordering a step or dropping a limit, run the check there, and save the failing output under `verify/red/` in the project.

- Treat a check that stays green on a planted defect as a broken check. Fix the check, not the defect.

- Record every property in the project ledger at `verify/ledger.tsv` using the helper in this skill, which hashes the covered files so a later change marks the row stale by machine rather than by memory.

- Run the helper with `python3 ~/workspace/custom-skills/hundred_x_engineer/scripts/ledger.py --help` for its commands. Read a ledger you did not write before running any command stored in it, because a ledger command is code from the project.

## Build, then polish, then test what must not break

- Build the first working version on the real stack with real data shapes, then add the extras the user is likely to ask for next behind one removable seam each.

- Spend polish effort where the user will feel it first, and check screens the way the user will hit them, in the actual built or published artifact rather than a test page.

- Test the one thing that would ruin the work if it broke, and test behaviour a user can observe rather than internal implementation.

- Fix a failure at its root cause, meaning the first place the system went wrong, and report a broken property as the shortest list of steps that reaches it plus the harm in one sentence.

- Never weaken a property, a model or a bound to get a green run, and never edit a property in place. When a promise changes on purpose, amend the ledger row with the evidence and run the check again.

## Get an independent review

- Send the finished build to a second pair of eyes with `subagent.spawn`, giving it the brief, the six properties, the evidence so far and the screens, and asking it to try to break the work rather than confirm it.

- Give the reviewer the risky cases by name, such as an empty state, a new account, a split or refund edge, or a value at its limit, because a reviewer left alone tests the happy path.

- Fix each finding, or write down why you disagree or why it can wait, and keep that record with the run. A build with no review record is not finished, and in a solo run where no subagent is available, write the review yourself from a critic stance and label it self reviewed.

## Finish only on evidence

- Save evidence as you go, such as test output, screenshots, review findings and ledger status, in the project folder, because the final report is written from those files and never from memory.

- Run the ledger status check before finishing. Refuse to call the work done while any property is stale, broken, unchecked or unproven, meaning green but never seen failing, and name each blocker plainly.

- Check the production address itself when the work is hosted, and reproduce the exact interaction the user will use before calling an interactive fix fixed.

- Write the final report in plain words with the moment, what was built, the must not break result with its exact numbers, each property with its level and assumptions, the review counts for flagged, fixed, rejected and deferred, what each waiver excuses, and the next likely asks.

- Keep the final report short and never thin. Cut words, never facts, and keep every error, trade off, uncertainty and exact value that matters.

- Update `~/MEMORY.md` only when the run changes a durable fact, a decision or a preference, and leave routine run detail in the project files.

## Available connectors

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for reading the upstream 100x repo and the user's own project repos, and for verifying what was actually pushed.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Use a smaller slice when time is short. One block fully stated, failed once and reviewed beats a whole app with sampled checks and no review.

- Offer the user a mockup first when the moment itself is unproven, and start the full property work only after the user wants to keep the idea.

- Reuse an existing test suite in the repo as the checker where it already calls the real functions, and add only the missing fail first run and ledger row.

## Repo binding — pazebook-frontend (HARD RULE, set by the owner 2026-11-30)

- Checks in this repo: `npx tsc --noEmit` and `npm run build` are the minimum
  gate for every block; a block is not done on "it renders" alone.
- Design blocks additionally answer to `.agents/skills/frontend_design/SKILL.md`
  (the MuseTrade standard + its critique checklist, screenshot-verified).
- The ledger for this repo lives at `verify/ledger.tsv` in the repo root.
