# Vercel preview validation

December 17, 2026. Vercel built local commit `841432e` as a protected Preview.
The build log confirmed that the package's Node 24.x requirement overrode the
project's Node 26.x setting. Open the [authorized Vercel preview](https://mexican-lottery-n1bjkvenr-jorgemgr94s-projects.vercel.app)
using an account with project access.

| Check | Evidence |
| --- | --- |
| Candidate deployment | Vercel reported READY with Preview as the target. The stable production deployment still served `5668a1c`. |
| Disabled recognition | A valid synthetic JPEG returned 503 `UNAVAILABLE` and `Cache-Control: no-store`. Requests that reached the app took about 154–992 ms in the observed burst. |
| Preview Firewall rule | Enabled and validated in Vercel. The rule matches Preview, POST and `/api/tables/prefill`, with ten requests per IP per 60 seconds. After ten allowed requests including the initial smoke request, the next request returned 429 in 75 ms. Tables still returned 200. The first request in the next window reached the app and returned 503 in 905 ms. |
| Preview browser smoke | Chromium laptop (English) and WebKit emulated tablet (Spanish) opened the empty collection, made a manual edit, previewed a synthetic image and returned to the intact manual draft. |
| Configured recognition | Pending a Preview-scoped provider key. The existing provider key is scoped to Production. There are no configured-preview status or latency measurements yet. |

The temporary Vercel CLI automation credential was revoked after verification,
and the unauthenticated preview still redirected to sign-in.

T071 remains open for the configured HTTPS check. Use the
[deployment runbook](../deployment.md) to add a separate Preview key after
the rate-limit check. Physical tablet and consented-photo evaluation remain
open in T072–T073.
