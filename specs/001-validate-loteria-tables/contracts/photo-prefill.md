# Photo prefill contract

`POST /api/tables/prefill` is the only application server operation. Use a
same-origin Next.js Node route on Vercel. Its only effect is to return editable
suggestions for FR-011. No authentication, database writes or file storage.

## Request

After preview, disclose that the selected photo goes to an external recognition
provider and may be retained under its [data policy](https://developers.openai.com/api/docs/guides/your-data).
The operator explicitly chooses Analyze photo. Offer manual entry instead.
Normalize orientation, preserve the full grid, resize to at most 2,048 px on
the longest edge and re-encode to JPEG without metadata in the browser.

| Part | Requirement |
| --- | --- |
| Content-Type | multipart/form-data with a generated boundary |
| photo | Exactly one JPEG file, 1–3,000,000 bytes, no extra fields |
| Whole body | At most 3,200,000 bytes including multipart overhead |
| Origin | Same origin as the app. Reject cross-origin submissions. |

Bound the body while reading even without a length header. Validate format by
decoding, cap dimensions at 2,048 per side and reject malformed images. Re-encode
without metadata before sending to the provider. Omit saved tables, card
libraries and user filenames. Card picture replacement itself stays local.

## Response

Return JSON with `Cache-Control: no-store`. Example HTTP 200 response:

```json
{
  "cells": [1, 2, 3, null, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
}
```

Use exactly 16 ordered positions, top left across each row. Each value is an
integer 1–54 or null. Preserve placement, including gaps. Prefer legible printed
numbers. Attempt to infer familiar Lotería figures when numbers are absent or unreadable.
Leave ambiguous or unrecognized cells null. Return duplicate suggestions in place
and flag both in the editor. Reuse manual validation. Never save automatically.

Prefill is assistive only. Test the workflow with controlled responses. Separately
measure uncorrected cell accuracy on five real table photos using the
[validation guide](../quickstart.md#5-test-prefill-persistence-and-deployment).
The MVP requires review, correction and manual fallback regardless of the measured
score. No minimum accuracy applies.

## Server adapter

Use a server-only `OPENAI_API_KEY` and `OPENAI_VISION_MODEL` with proposed default
`gpt-5.4-mini-2026-03-17`. Submit one foreground Responses request with the JPEG
as an inline image, high detail, `store: false`, strict JSON Schema for the
single required cells array and no extra keys. Treat image content as data.
Revalidate output independently. Disable automatic retries, abort the upstream
call after 20 seconds and reserve 30 seconds for the Vercel function. Keep
request bodies, image contents and credentials out of application logs.
Log only request ID, duration and outcome code.

## Errors

Example HTTP 422 response:

```json
{"error":{"code":"NO_GRID","message":"No table found. Try another photo or enter cards manually."}}
```

| HTTP | Code | Operator recovery |
| --- | --- | --- |
| 400 | INVALID_INPUT | Select one valid image. |
| 403 | ORIGIN_DENIED | Reopen the editor on the app origin. |
| 413 | TOO_LARGE | Choose a smaller image. |
| 415 | UNSUPPORTED_IMAGE | Choose an image the browser can convert to JPEG. |
| 422 | NO_GRID | No recognizable cells, refusal or unusable grid. Retry with a clearer photo. |
| 429 | RATE_LIMITED | Respect Retry-After when present or continue by hand. |
| 502 | INVALID_RESPONSE | Incomplete or invalid provider output. Retry manually. |
| 503 | UNAVAILABLE | Missing credentials or unavailable provider. Continue by hand. |
| 504 | TIMEOUT | Offer retry and manual entry. |

Keep error codes stable. The English message in the example is diagnostic.
Map each code to translated UI copy at display time. Use a localized generic
error for unknown codes or non-JSON failures. Never display raw provider or
server messages. Switching language during recognition updates the disclosure,
status and eventual result without resending the image or clearing suggestions.

Do not return provider details. A platform error may have no JSON body.
Handle that, connectivity loss and camera denial without losing the draft.
Ignore late responses after editing, cancellation or choosing another photo.
A successful response populates a draft only. A confirmed save always passes
the same cell and set uniqueness checks as a manually entered table.
