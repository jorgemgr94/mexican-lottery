# Vercel preview validation

T071 remains open. GitHub reported a completed Vercel deployment for the
previous main commit, `5668a1c`, and the repository homepage points to the
existing public Vercel site. The Vercel project configuration shows a
Production-only provider key and automatic domain assignment for the
production branch.

| Check | Evidence |
| --- | --- |
| Existing project | GitHub's Vercel status links to the `mexican-lottery` project. |
| Candidate preview | The candidate Preview is being prepared with recognition disabled. |
| Disabled recognition over HTTPS | Pending on the candidate preview. The local production build returned a non-cacheable 503 for a valid image with the key unset. |
| Firewall limit and recovery | Pending a rule scoped to the Preview environment and verified HTTPS traffic. |
| Configured recognition | Pending a verified rule, a Preview-scoped provider key, and a consented test image. Deployment status and latency for these calls are unmeasured. |

Use the [deployment runbook](../deployment.md) for the HTTPS checks, including
the disabled-provider smoke test, the route limit, and the configured preview.
