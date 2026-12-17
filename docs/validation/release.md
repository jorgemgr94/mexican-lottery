# Release evidence

| Constitution or release requirement | Evidence and status |
| --- | --- |
| TypeScript, Next.js and reproducible shared game rules | The production build and automated suites exercise the common interactive and simulation rules with reference decks. [Build results](build.md) |
| Bilingual use and accessibility | Local laptop and tablet-emulated checks cover navigation, focus, names, annotations, announcements and recovery. Physical tablet sign-off and the playable study are pending. [Language matrix](languages.md), [device checks](devices.md) |
| Browser-local data and immutable history | Cross-tab tests covered scoped deletion, quota recovery, stale records and isolated origins. A local production-build rehearsal switched from `5668a1c` to the candidate and back on the same origin. The same profile retained its language, table, round winner and saved simulation summary. A second hostname had separate empty storage. |
| Photo boundary and production operating conditions | Mocked tests and disabled-provider smoke tests passed locally and on the protected HTTPS preview. The Preview Firewall limit was exercised. Configured recognition and the five-photo sample are pending. [Preview](preview.md), [photo evidence](photos.md) |
| Stable deployment | The owner approved deployment from `main`. Vercel served `263bfb1` on the stable domain. The HTTPS smoke check returned 200 for Rounds, Tables, and Simulations and 404 for the retired design review. Stable-domain data survival across a release, production/preview storage separation on Vercel, and a hosted rollback check remain open. The local rehearsal used disposable IndexedDB records and schema version 1. |

T067–T070 are complete. T071–T074 remain open for configured preview recognition,
the five-photo results, physical tablet and operator study evidence, and the
remaining hosted data checks. The owner reported live MVP testing and described
the observations as design follow-ups. The report did not include the detailed
results required by those checks.

[Live application](https://mexican-lottery-ivory.vercel.app) ·
[Deployment runbook](../deployment.md).
