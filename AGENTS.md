# Working on Lotería

Use the [constitution](.specify/memory/constitution.md) for product principles,
the [La Feria reference](docs/design/la-feria.md) for current UI decisions and
the [README](README.md) for commands. Earlier validation reports describe
their own release. Check current behavior before reusing an older requirement.

- Use Node 24, npm and the committed package-lock.json. Keep TypeScript strict.
  Write code, comments, tests, documentation and commits in English. Provide
  equivalent en-US and es-MX UI, including errors and accessible names.
- Use the shared domain rules for rounds and simulations. Cover rule changes
  with deterministic fixtures. Preserve existing browser data and historical
  snapshots. Mock external recognition in routine tests.
- For a new workflow, identify the operator's task and test the uncertain
  interaction with realistic data before expanding it across modules. Follow
  the [playbook](docs/mvp-playbook.md) for larger changes. Implement scoped
  refinements directly within the approved design.
- Keep commits focused and use Conventional Commits. Inspect the index first.
  Stage only relevant files and leave unrelated work intact. Use the branch
  and release permissions specified for the task.
- Run focused checks while iterating. Before shipping, run `npm run verify`
  and the relevant production Playwright cases. For UI changes record both
  locales, target layouts and interactions checked. Keep verified Spec Kit
  tasks current. Report test gaps, commits and review URLs accurately.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
