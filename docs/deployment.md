# Deploy Lotería 4×4 on Vercel

Use the **Next.js** framework preset, the repository root as the Root Directory,
and Node.js **24.x**. Install from the committed npm lockfile with `npm ci`.
Use `npm run build` as the build command and the Next.js output directory
selected by Vercel. The app needs the Node function for
`POST /api/tables/prefill` and a stable production hostname for IndexedDB.
[Vercel build settings](https://vercel.com/docs/builds/configure-a-build),
[Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

## Separate preview and production

Use an HTTPS Preview deployment of the candidate commit. Keep **Auto-assign
Custom Production Domains** disabled while release approval is pending. A push
to the production branch can otherwise assign its build to the live domain.
Record the candidate commit, preview URL, and current stable deployment before
validation. A preview URL uses its own browser storage even when opened in the
same browser profile. [Vercel environments](https://vercel.com/docs/deployments/environments),
[Vercel deployment promotion](https://vercel.com/docs/deployments/promoting-a-deployment).

Keep `OPENAI_API_KEY` and the optional `OPENAI_VISION_MODEL` in project
environment variables. Scope the Preview key to the trusted evaluation branch
and use a separate provider project/key for Production. Leave the key unset
for the initial preview. A valid photo then returns HTTP 503 with
`UNAVAILABLE` and the operator can keep editing or enter cards manually.
For an environment change, create a new deployment. The empty values in
`.env.example` are the local configuration template.
[Vercel environment variables](https://vercel.com/docs/environment-variables).

## Apply and verify the route limit before adding credentials

In the project Firewall, publish a rate-limit rule with all three conditions:

- Environment equals Preview for the preview rule.
- Request path equals `/api/tables/prefill`.
- Request method equals `POST`.

Count per client IP and use a fixed window of 60 seconds with a limit of 10
requests and the `rate_limit` action. Confirm the rule applies to the target
hostname. Apply and verify an equivalent Production-scoped rule before enabling
paid recognition for a promoted release. Review the effect of shared Wi-Fi and
NAT at the study venue.
[Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).

With the key still unset, use one approved test IP and a consented or synthetic
small JPEG. Submit valid same-origin requests with photo analysis and verify
the app's 503 response inside the allowance. Verify that excess requests return
429, the Firewall records the limit action, and the next window permits a
request. Confirm the regular pages and manual editor remain usable. The
Firewall response can be non-JSON, which the editor handles as a recoverable
error. Record the anonymized status and latency in `docs/validation/preview.md`.
Keep recognition disabled wherever the limit cannot be verified.

Use provider project budgets and usage alerts to monitor spend, and apply
available provider rate limits alongside the Vercel rule. Use the default
vision model or an approved override. The adapter sends one high-detail image
per analysis with automatic retries disabled and a 20-second upstream deadline.
After enabling the Preview key, verify one successful consented analysis before
running the five-photo protocol. Record status, duration, and cell counts
without images, credentials, or provider payloads.
[OpenAI project settings](https://help.openai.com/en/articles/9186755-managing-your-work-in-the-api-platform-with-projects).

## Promote and verify rollback compatibility

Review `docs/validation/release.md` and obtain explicit release approval before
assigning the candidate to the stable production domain. A promotion from
Preview rebuilds with Production environment variables. A staged production
build already uses those variables. Check the build identity and provider
configuration after promotion. [Vercel deployment promotion](https://vercel.com/docs/deployments/promoting-a-deployment).

Use a disposable browser profile with a known test table and saved results on
the stable origin before promotion. After deployment, reload the same origin
and check the table, language, and both histories. Open the preview origin
from that profile and check its separate collection. Keep the stable URL when
rolling back. Compare IndexedDB schema versions and verify that the target
build opens the current database with a disposable profile before relying on
it. Rolling back an app build leaves the browser database in place.
[IndexedDB and the same-origin policy](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology#same-origin),
[Vercel Instant Rollback](https://vercel.com/docs/instant-rollback).
