# From idea to a playable MVP

Decide what a good first session feels like before spending weeks building the
rest of the product. Use Spec Kit to capture the decisions, break the work into
usable increments, and keep implementation moving independently.

For a new product, start with the [kickoff prompt](#kickoff-prompt). For a
change to Lotería, use the [current La Feria reference](design/la-feria.md)
and the [repository instructions](../AGENTS.md).

## What Lotería taught us

Our [first design review](validation/design.md) checked contrast, keyboard
access, translation, and tablet layouts. It used two tables. A real caller
needed to follow 26, keep the draw button within reach and find the leaders
after each draw. The original [design system](../specs/001-validate-loteria-tables/design-system.md)
explicitly kept tables in ID order. An early playable prototype with a full
room would have exposed that tradeoff.

| Decision to make early | How to test it cheaply |
| --- | --- |
| What should the user see first? | Open a fresh profile and ask someone to start without instructions. |
| What must stay in reach? | Repeat the main action ten times on the target device. Watch for scrolling, hand travel and shifting controls. |
| What changes at real volume? | Try empty, typical and crowded screens with real assets and long translated text. |
| Can a rule reward unintended behavior? | Ask how a player would exploit it. In Lotería, distinguish chosen table numbers from independently drawn tiebreak cards. |
| What happens after interruption? | Reload mid-task, retry a failed save and reopen a result after changing its source. |

## Choose the smallest useful process

| Scope | Recommended path |
| --- | --- |
| New product or major redesign | Discovery → rendered alternatives → clickable prototype → chosen design → Spec Kit → implementation |
| New workflow within an established design | Prototype the uncertain step, reuse shared controls, then specify the behavior and risks |
| Small refinement or bug | Describe the expected behavior, implement directly, run focused checks and record the result |

### 1. Explore the experience

Write a one-page brief with the primary user, their setting, the job they
need to finish, a measurable success signal and what can wait. Map one
first-time journey and one returning journey. Identify decisions only the
product owner can make.

Render three genuinely different approaches to the **same** difficult screen.
Vary navigation, information density and interaction, keeping the content
constant. Compare them against the same user task and recommend one. A short
review here is usually the most valuable time for owner input.

Make the selected direction clickable. Try it on the smallest intended display,
with realistic content, a full data set and one recoverable error. Watch a
person use it when possible. Record where they hesitate. Distinguish observed
behavior from assumptions and screen emulation from physical device testing.

Save the selected screens, flows, component states, responsive rules, copy
and accessibility expectations together. Include the decisions that changed
during review. Use this reference across every module.

### 2. Capture decisions in Spec Kit

This repository also includes five local skills. Use
[`$product-discovery`](../.agents/skills/product-discovery/SKILL.md),
[`$design-exploration`](../.agents/skills/design-exploration/SKILL.md) and
[`$design-prototype`](../.agents/skills/design-prototype/SKILL.md) to explore
an idea. Use [`$ux-audit`](../.agents/skills/ux-audit/SKILL.md) and
[`$release-check`](../.agents/skills/release-check/SKILL.md) to review working
software. The Spec Kit commands below use the separate Spec Kit installation.

| Step | Expected outcome |
| --- | --- |
| `$speckit-constitution` | Durable principles such as accessibility, data ownership and shared business rules. Reuse an existing constitution when it fits. |
| `$speckit-specify` | User outcomes, scope, reference screens and observable acceptance criteria. |
| `$speckit-clarify` | Resolve consequential uncertainty about rules, data or user decisions. |
| `$speckit-plan` | Architecture, risk, recovery and how to verify the chosen experience. |
| `$speckit-tasks` | Small independently demonstrable increments, each with evidence of completion. |
| `$speckit-analyze` | Catch conflicts between the brief, requirements, plan and tasks before implementation. |
| `$speckit-implement` | Deliver and verify the agreed scope, committing at working milestones. |

For example, replace “make the board responsive” with “at 1024 × 768 with
27 tables, display four upright columns, keep Draw reachable and put the
leaders first after each saved draw.” See the [gameplay specification](../specs/003-la-feria-gameplay/spec.md).

### 3. Deliver the core journey first

For Lotería, a useful first increment would have let someone pick sample
tables, draw illustrated cards, finish a round and understand the winner.
Then add editing, resume and history, followed by simulations, photo import
and optional voice. Bring persistence forward whenever losing work would
invalidate the trial. Choose the order by what you need to learn next.

For each increment, test the main task and its riskiest failure. Compare the
rendered result with the chosen design. Save a review URL or screenshots,
list outstanding evidence and mark only verified tasks complete.

## Set up a reusable starter repository

Keep defaults in one template, then adapt them to each product.

| Where | What belongs there |
| --- | --- |
| Personal `~/.codex/AGENTS.md` | Cross-project preferences, working style and default tools |
| Repository `AGENTS.md` | Actual stack, commands, project constraints and delivery expectations |
| `.specify/memory/constitution.md` | Durable product and engineering principles |
| `docs/design/` | Current designs, states, realistic fixtures and links to approved examples |
| `.agents/skills/` | Repeatable discovery, design, audit and release workflows |
| Package scripts and Git hooks | Fast local feedback, formatting and Conventional Commits |
| GitHub Actions and PR template | Reproducible checks, user-visible evidence and limitations |

For a new TypeScript web app, start with strict TypeScript, Next.js if it
fits, one package manager and lockfile, Oxlint, Oxfmt, Vitest, Playwright,
Commitlint and Lefthook. Consider pnpm for a new repo. Lotería uses npm
throughout local development and Vercel, with ESLint retaining Next.js checks.
Choose hosting, storage and authentication around actual product needs.

### Personal instructions to adapt

```md
Prefer strict TypeScript, pnpm for new projects, Oxlint and Oxfmt.
Respect the project's existing lockfile and deployment commands.
Keep code, tests, documentation and commit messages in English.
Use Conventional Commits at working milestones. Stage only relevant changes.
Explore the primary experience before building a new product.
Reuse approved designs and verify realistic layouts for UI changes.
Resolve routine implementation decisions independently.
Run appropriate checks and distinguish automated results from manual evidence.
Report verified outcomes, commits, review links and remaining blockers.
Follow the release permissions given for the current project.
```

### Before calling an MVP ready

- [ ] A new user can complete the main journey with representative content.
- [ ] A returning user can recover or resume where the product promises it.
- [ ] The primary action, empty state, loading, errors and recovery work on target devices.
- [ ] Formatting, lint, typecheck, relevant tests and a production build pass from a clean install.
- [ ] The release report separates local, CI, preview, production and physical-device evidence.
- [ ] Any untested dependency, paid service, migration or rollback risk has an explicit owner or next step.

## Kickoff prompt

```text
/goal

I want to build [product] for [people] who need to [job] on [devices].
Success means [observable result]. My constraints are [constraints].

Start with product discovery. Identify risky assumptions, the smallest
useful release, and the first-time and returning user journeys.

Show three rendered design directions for the hardest screen with the
same realistic content. Compare them on usability, accessibility and
implementation cost. Recommend one and stop for my design review.

After I select a direction, prototype the core journey and a recovery
case. Capture the chosen design and acceptance criteria before starting
Spec Kit and production implementation. Follow my project instructions.
```
