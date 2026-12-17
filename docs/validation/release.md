# Release evidence

| Constitution or release requirement | Evidence and status |
| --- | --- |
| TypeScript, Next.js and reproducible shared game rules | The production build and automated suites exercise the common interactive and simulation rules with reference decks. [Build results](build.md) |
| Bilingual use and accessibility | Local laptop and tablet-emulated checks cover navigation, focus, names, annotations, announcements and recovery. Physical tablet sign-off and the playable study are pending. [Language matrix](languages.md), [device checks](devices.md) |
| Browser-local data and immutable history | Cross-tab tests covered scoped deletion, quota recovery, stale records and isolated origins. A local production-build rehearsal switched from `5668a1c` to the candidate and back on the same origin. The same profile retained its language, table, round winner and saved simulation summary. A second hostname had separate empty storage. |
| Photo boundary and production operating conditions | Mocked tests and disabled-provider smoke tests passed locally and on the protected HTTPS preview. The Preview Firewall limit was exercised. Configured recognition and the five-photo sample are pending. [Preview](preview.md), [photo evidence](photos.md) |
| Stable deployment | Release approval, promotion, stable-domain data survival, production/preview separation, and rollback verification on Vercel remain pending. The local rehearsal used disposable IndexedDB records and schema version 1. |

Only T067–T070 are eligible for local sign-off. Keep T071–T074 open until their
remaining evidence is recorded. At verification, Vercel still automatically assigned production domains on
main pushes. Publishing the local commits requires disabling that setting
or separate release approval. The [deployment runbook](../deployment.md)
specifies the gate for enabling paid recognition and the steps for approved
promotion.
