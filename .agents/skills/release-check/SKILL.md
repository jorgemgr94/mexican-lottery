---
name: release-check
description: Assess a Lotería release candidate against local checks, GitHub Actions, deployment identity and browser storage evidence. Use for release readiness or post-deployment verification.
---

Identify the candidate SHA, branch, staged paths and review URL. Read
[deployment guidance](../../../docs/deployment.md) for the applicable environment.
Inspect the diff for changes to IndexedDB, shared rules or external requests.

Use the [project commands](../../../README.md) and check CI for the same SHA.
Distinguish passing, skipped, failed and unrun checks. For UI changes consult
[the design reference](../../../docs/design/la-feria.md). For data changes
verify continuity on the same origin and specify the rollback implications.

Use disposable test data. Keep routine recognition checks mocked. Run live
checks, pushes or promotion only within the user's authorized scope. If
deployment is in scope, verify the matching deployment and the changed journey
at its actual URL. Report relevant evidence, remaining limitations and links.
