# Static design review

Reviewed December 16, 2026 against the [design system](../../specs/001-validate-loteria-tables/design-system.md),
[reference board](../../specs/001-validate-loteria-tables/design-board.svg),
and [quickstart §1](../../specs/001-validate-loteria-tables/quickstart.md#1-review-static-components).
Run `npm run dev` and open the [local review](http://localhost:3000/design-review).
The review route returned HTTP 200 in development and HTTP 404 in the production build.

## Screenshots

| Layout and browser | English | Mexican Spanish |
| --- | --- | --- |
| 1366 × 768 laptop, Chromium 160 | [Round](design-screenshots/laptop-en-US.webp) · [All page fixtures](design-screenshots/laptop-en-US-all-states.webp) | [Round](design-screenshots/laptop-es-MX.webp) |
| 1024 × 768 landscape tablet, WebKit 27.2 touch emulation | [Round](design-screenshots/tablet-landscape-en-US.webp) | [Round](design-screenshots/tablet-landscape-es-MX.webp) · [Confirmation](design-screenshots/tablet-confirmation-es-MX.webp) |
| 768 × 1024 portrait tablet, WebKit 27.2 touch emulation | [Round](design-screenshots/tablet-portrait-en-US.webp) | [Round](design-screenshots/tablet-portrait-es-MX.webp) · [All page fixtures](design-screenshots/tablet-portrait-es-MX-all-states.webp) |

Chromium stress checks in Spanish include [320 CSS px](design-screenshots/narrow-es-MX.webp),
[grayscale marks](design-screenshots/narrow-grayscale-es-MX.webp), and
[200% browser zoom](design-screenshots/laptop-200-percent-es-MX.webp).

## Findings

| Check | Observed |
| --- | --- |
| Round and navigation | The current number, primary draw control, and marked cells are easy to locate in both languages. The deck sits to the right of the tables on laptop and landscape tablet and above them in portrait. The round marks and counts use the same ordered draws across both tables. |
| Wrapping and zoom | Spanish headings and controls wrap without clipping. The section links collapse into a disclosure on narrow layouts. At 320 CSS px the editor keeps all four columns and the results scroll internally with the table ID visible. Chromium at actual 200% zoom reported a 683 CSS px viewport and 683 CSS px document width. |
| Language and draft | Native keyboard type-ahead selected Español in Chromium and WebKit. The selector retained focus. The title, document language, labels, and announcement updated, and the chosen card survived both language switches. |
| Modal and drawer | The confirmation moved focus to Keep playing and described the round and table count. Tab and Shift+Tab stayed in the card picker. Escape closed the confirmation and history drawer and returned focus to the opener. Choosing a card returned focus to its cell. |
| Touch and target sizes | Both WebKit tablet contexts selected a cell and picked a card via touch. Measurements found every visible interactive target at least 44 × 44 CSS px. The language select measured 48 CSS px high. |
| Feedback states | Both languages showed the empty editor, repeated card indicators, duplicate-layout alert, labeled invalid field, photo disclosure and corrections, comparison rates, loading, pending, disabled reason, and retry recovery. The pending Draw action retained keyboard focus. |
| Contrast and motion | The computed palette pairs meet 4.5:1 for text and 3:1 for control boundaries. White checks remained distinct on marked cells in grayscale. The Draw transition computed to 0 seconds with reduced motion. |

The first pass found a 23 px native select in macOS WebKit, crowded navigation at
narrow widths, and a late metadata update that could override a language change.
The fixes preserved the native selector with a 48 px target, collapsed the section
links at narrow widths, and made the title follow the same React language state
as the rest of the screen. The revised checks passed in Chromium and WebKit.

Computed contrast ratios were ink on paper 12.84:1, muted text on paper 5.91:1,
action on paper 7.51:1, surface on action 8.10:1, surface on mark 6.93:1,
ink on gold 8.38:1, danger on surface 6.90:1, and input borders on paper 3.66:1.

## Reproduction

Run `npm run test:e2e` after installing Playwright Chromium and WebKit.
The four projects passed 16 checks in total, including the shell checks.
Type checking, lint, the two Vitest setup checks, and the production build also passed.
The playable operator study belongs to T073.
