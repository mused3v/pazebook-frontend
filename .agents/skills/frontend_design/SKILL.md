# Frontend Design (Muse adaptation)

Adapted for Muse from anthropics/skills frontend-design (Apache 2.0, LICENSE.txt in this folder). The upstream studio method is kept. Two things change for Muse: builds go through the artifact tools or the project's own stack, and the user's standing style rule wins over upstream risk taking.

Use this skill when building a new UI or reshaping an existing one, in an artifact, a Space, or a project frontend. Do not use it for a pure backend change or a one line style fix.

## Ground the design in the subject

- Name the subject, the audience and the one job of the design before choosing any look, and propose that reading to the user when the brief does not state it.

- Take distinctive choices from the subject's own world, meaning its materials, words and habits, rather than from a generic template.

- Follow the user's standing style rule unless the brief for this piece says otherwise: professional, aesthetic and simple, meaning minimal, clean and deliberate, never kiddy or cartoonish, and never a busy collage of icons. The MuseTrade screens are his concrete benchmark for a real product look.

## Plan in tokens before building

- Write a compact plan first with 4 to 6 named colour values, the typefaces and their roles, a one sentence layout concept, and the principles that make this design specific to this brief.

- Review the plan against the brief before any code. If a part reads like the default you would produce for any similar page, revise that part and say what changed and why.

- Watch for the known generated defaults and do not spend free choices on them: a big number with a gradient accent as the hero, identical rounded cards with the same shadow for everything, an all caps eyebrow label over every heading, accenting one word of a headline in another colour, numbered markers on content that is not a sequence, and fade up entrances on every section.

- Keep line lengths under about 80 characters, use one type family or two clearly distinct ones, and let typography carry personality through scale, weight and spacing rather than decoration.

## Build with restraint

- Spend boldness in one place. Let one element be the memorable thing, keep everything around it quiet, and cut any decoration that does not serve the brief.

- Use structure to carry information. Borders, dividers, numbering and labels must encode something true about the content, never just decorate it.

- Use motion only when it answers a person's action or draws attention once, such as one page load reveal, and respect reduced motion.

- Write interface copy in plain active words from the user's side. A control keeps the same name through the whole flow, errors say what happened and how to fix it without apologising, and an empty screen invites the next action.

- Build to the quiet quality floor without announcing it: responsive down to phone width, visible keyboard focus, accessible contrast, and no horizontal scrolling.

## Critique from the real build

- Screenshot the built result at phone and desktop widths and critique it against the plan and the brief, in the actual artifact or published build rather than a test page.

- Apply the mirror test before delivery: remove one accessory, meaning the weakest decorative element, and check that nothing overlaps, spills or sits dead centre by accident.

- Note what you tried in the project notes when a design direction is rejected, so a later pass does not repeat it.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Offer two token plans at a real taste fork when the user is present, build the stronger one as the default, and keep the other easy to switch to.

- Recreate an attached reference image in its style rather than pasting it in as an asset, and check the build against the reference's countable spec before claiming a match.

## The MuseTrade standard (the user's benchmark — walkthrough 2026-11-29)

The user's concrete definition of "simple but professional". Distilled from
a full walkthrough of musetrade.net (Signal Board, Simulate, Playground,
Research, Pricing, Docs) plus the user's own screenshots of the signed-in
Orders and Portfolio pages. Full notes:
`~/workspace/research_notes/musetrade-design-walkthrough-20261129/report.md`.
The public site runs dark, the signed-in app runs light — the SYSTEM below
is identical in both. Apply the system, not the theme. When a brief names
colours, keep the brief's palette and adopt every structural rule.

### Structure rules (non-negotiable)
1. **One accent.** A single colour carries every action, active state and
   link. Green and red are reserved for positive/negative VALUES only;
   amber only for warnings. Nothing else gets colour.
2. **Hairlines, not shadows.** Panels separate by a one-step background
   change plus a 1px border. Drop shadows are essentially absent. If a
   design needs a shadow to separate two things, the background steps are
   wrong.
3. **One panel, hairline rows.** Related content lives in ONE panel divided
   by hairlines — never a card inside a card inside a card. A separate card
   is earned only by a genuinely distinct object (one product, one order,
   one plan). This is the direct cure for "too many boxes" messiness.
4. **Micro-label + hero value.** Every metric is a small uppercase
   letter-spaced muted label (11–12px) ABOVE a large bold value. Numbers
   are the heroes; labels whisper. In tables, numbers right-align; in stat
   blocks, left-align; a small muted sub-line under a value is normal.
5. **One control vocabulary.** Solid accent primary button; bordered
   secondary; segmented pill group in an inset track for every choice of
   2–5 options (active = solid accent pill); small pill toggle with its
   label written as a sentence; chips are full-round with a thin border.
   Invent no new control when one of these fits.
6. **Forms confess their state.** A disabled primary stays in place,
   dimmed, with a short muted caption saying why ("Sign in to run.").
   Above the main action, one summary line restates the user's choices.
   Gating and limits are designed in, never hidden.
7. **Density from data, not decoration.** No illustrations, no icon
   collages, no gradient dressing. A screen earns richness from its
   numbers, rows and labels. Rows run 48–56px: dense, but every row
   breathes.
8. **Layout rhythm.** Wide content ~1350–1400px, prose ~1050–1150px,
   centred, with 16–24px gaps between blocks and the same gap inside.
   Cards radius 10–16px. One persistent top bar; active page = a subtle
   pill behind the nav label. Sidebars are text-only (active item = soft
   pill background) and appear only in settings/account-style sections.
9. **Type discipline.** One sans family. H1 30–36px bold and FUNCTIONAL
   (it names the screen's job, not a slogan); H2 20–24px bold; body
   14–15px; secondary text smaller and muted. Bold inline emphasis inside
   prose instead of coloured text.
10. **Inputs.** Label above the field, small and muted. Unit suffix inside
    the field's right edge (BDT, %, days). Paired short fields share a row.

### Critique checklist (run before delivering any screen)
- Count the accents: is there exactly one (plus value green/red)?
- Count nested cards: anything deeper than panel → row is a defect.
- Can every metric be read as label-whisper + number-hero?
- Does every choice use the segmented pill or the toggle — nothing bespoke?
- Does every disabled or gated action explain itself in muted text?
- Remove all decoration mentally: does the screen still look rich from
  its data alone? If not, the data layout is wrong, not the decoration.

## Repo binding — pazebook-frontend (HARD RULE, set by the owner 2026-11-30)

In THIS repo, designing a frontend means, without exception:
1. **Discipline:** the `hundred_x_engineer` skill in `.agents/skills/` — brief
   first, blocks with six properties, fail-first checks, evidence-gated finish.
2. **Design law:** this skill, including "The MuseTrade standard" above.
   **musetrade.net is the standing design inspiration** — when unsure how a
   screen should feel, the answer is how MuseTrade does it: one panel,
   hairline rows, whisper labels over hero numbers, one accent, no decoration.
3. **Stack conventions (the owner's way):**
   - Next.js App Router. `app/<route>/page.tsx` stays thin — it renders one
     feature component. Real UI lives in `components/<feature>/<Feature>Main.tsx`.
   - Server work and secrets go through Next.js API routes
     (`app/api/**/route.ts`). The browser NEVER calls an outside backend
     directly; it calls the API route, which forwards.
   - All data flows through `api-service/`: `endpoint.ts` (paths),
     `interceptor.ts` (the one fetch wrapper + session), `api-service.ts`
     (typed service functions). Components never call `fetch` themselves.
   - Tailwind CSS v4 only. Design tokens live in `app/globals.css` as CSS
     variables mapped through `@theme inline` (bg-panel, border-line,
     text-ink-soft, bg-accent, .tnum for figures). No hand-written CSS
     classes, no second stylesheet, no inline style attributes for layout.
   - Themes: next-themes, class strategy. Design with the token roles, not
     raw colours, so light and dark are the same system.
4. **Before calling any screen done:** run the 6-point critique checklist
   from the MuseTrade standard against a screenshot of the real build.
