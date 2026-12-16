# Lotería 4×4 design system

Start every screen with the same visual vocabulary. Build a static component review
with the editor, round and result states before connecting storage or the game engine.
Use [the reference sheet](design-board.svg) for the laptop header, language
selector, play layout and color samples. The interaction requirements live
in the [screen contract](contracts/screens.md).

## Reading order

A printed game table is the reference. Use warm paper, solid ink rules and a small
geometric flower as a recurring registration mark. Reserve the saturated blue for
the action that advances the current task. A player's eye should find the large
number, the next action and the latest marks in that order. Use plain backgrounds
behind numbers, including on custom pictures. Keep the analytical views quieter
with aligned columns and short, specific labels.

## Tokens

Expose these roles as CSS custom properties in `src/styles/tokens.css`. Components
consume the roles through CSS Modules. Samples below use opaque colors.

| Role | Value | Use | Contrast |
| --- | --- | --- | --- |
| paper | #FAF5E9 | Page background | — |
| surface | #FFFEFA | Grid, drawer, forms | — |
| ink | #162E42 | Headings, numbers, rules | 12.84 on paper |
| muted | #4E6170 | Secondary text | 5.91 on paper |
| action | #204AA3 | Primary fill, links, focus | 8.10 with surface |
| mark | #086555 | Marked cell fill with check | 6.93 with surface |
| gold | #FFBD3F | Current card, winner highlight | 8.38 with ink |
| danger | #A62B34 | Error text, destructive confirmation | 6.90 with surface |
| line | #76818A | Required input boundaries | 3.66 on paper |

Pair gold with ink and an ink outline. Keep all text at 4.5 to 1 or better
and essential graphics and control boundaries at 3 to 1 or better. Check computed
states, including hover. See [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
and [control contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

- Use Georgia, serif, bold for the wordmark and page title (32/38 px). Use
  system sans for controls and body (16/24), labels (14/20), table headings
  (20/26) and action text (18/24 bold). Use tabular figures for all measurements.
  Scale the drawn number from 56 to 96 px and table figures from 18 to 28 px.
  Convert type to rem and support zoom without clipping.
- Space in steps of 4, 8, 12, 16, 24, 32 and 48 px. Use 8 px radii on cells and
  buttons, 16 px on panels, 1 px control rules and a 2 px frame on the draw card.
  Keep shadows to a small solid offset on the deck to suggest stacked paper.
- Every interactive hit area is at least 44 × 44 CSS px. Standard controls are
  48 px high, Draw card is at least 56 px. Allow wrapping for longer names.

## Layout rules

| Viewport | Frame | Active round |
| --- | --- | --- |
| 1200 px and wider | Center at 1440 px max, 32 px gutters | Two or more table columns, sticky 320–360 px deck on right |
| 900–1199 px or landscape tablet | 16 px gutters and gaps | One or two columns left, right deck 30% with a 240 px minimum |
| Narrow portrait or zoom | 12–16 px gutters, wrapping navigation | Compact current card and draw control above one column, history opens on demand |

Keep complete 4×4 tables together with their heading and marked count. Scroll through
participants in stable ID order. Do not move a table when a new card matches. Keep
the deck reachable while scrolling. At short heights compress the artwork first.
At 320 CSS px allow one 4×4 editor grid with 44 px cells and a picker below.
Move wide result tables into labeled horizontal scroll areas with a visible ID column.

## Language switcher

Use a labeled native select in the shared header. Display the options **English**
and **Español** in their own languages, with the selected name always visible.
Give the control a translated “Language” label. Set each option's language for
assistive technology. Avoid flag icons and abbreviations.

| Layout | Placement |
| --- | --- |
| Laptop | Wordmark, destination navigation, language selector, then local save status. |
| Landscape tablet | Keep the selector beside the wordmark. Wrap navigation or move status to the next row before narrowing the selector. |
| Portrait and zoom | Keep the selector visible above the content. Stack it below the wordmark if needed. |
| Modal or drawer | Place the same selector inside the active dialog, separate from confirmation and close controls. The background remains inert. |

The reference shows English selected between navigation and save status. Use
the standard 48 px control height and focus ring. Size the selector to the
longer option with space for the native arrow. Tab reaches it, the keyboard
can change the selection, and focus stays on the control after switching.
Announce the change once in the selected language. Preserve scroll position,
dialog state, pending operations and entered values. Never trigger a primary
action when closing the selector. Keep the active selection in the current
tab until the operator changes it or reloads. Translate default card labels
while displaying custom names exactly as entered.

Let labels, counts, warnings and confirmation text wrap. Keep the current card,
Draw card control, selected language and active navigation identifiable in
both languages. Avoid fixed text widths and truncation. Test the longest Spanish
labels at 200% zoom and 320 CSS px with all touch targets intact.

## Components and interaction states

| Component | Required behavior |
| --- | --- |
| Navigation | Rounds, Tables, Cards, Simulations. Mark the current destination with underline and current-page semantics. Offer Resume round when appropriate. Translate all destination and action labels. |
| Button | One primary per task. Hover adds an inset rule. Press darkens to ink. Pending shows a verb and prevents reentry. Disabled actions include a nearby reason. |
| Focus | Use a 3 px action ring outside a 2 px surface gap. Preserve visible keyboard focus during updates. |
| Card face | Display an immutable number and editable name. Generic art uses the geometric motif and a large number. Fit custom art without cropping, with a separate number plate. |
| Table grid | Read-only during play. A marked cell has a check, solid fill and an accessible marked label. An empty editor cell exposes row, column and Add card. A conflicting cell has an error outline and text. |
| Picker | Use named buttons with number and picture. Preserve selected state. Show which numbers are already used and return focus to the invoking cell. |
| Selection | A table row toggles a visible checkbox. Show the selected count beside the next action. |
| Drawer and dialog | Label the heading, contain focus, support Escape and restore focus. Default to the safe choice on destructive prompts. Use the [WAI modal pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). |
| Results | Show counts beside percentages, denominator in the heading and unavailable rates as “No appearances”. Provide numbers and labels alongside any bars. |

Use a single polite status announcement per accepted draw with number and count.
Use alerts for failures and move focus to the first invalid field after submission.
Limit highlight transitions to 150 ms, remove movement with reduced motion, and
never delay play for animation. Keep destructive controls separated from Draw card.

## Review before completion

Render each screen in English and Spanish in empty, loading, ready, error and
recovery states as applicable. Record the language alongside each screenshot.
Record laptop and tablet screenshots, layout, keyboard path, touch measurements,
contrast and defects with the change. Verify marked cells in grayscale, 200% zoom
and reduced motion. Complete the [static review](quickstart.md#1-review-static-components)
before wiring data. Repeat the visual checks on each implemented screen.
Run the [operator study](quickstart.md#6-test-usability-in-a-playable-round)
separately once the round is playable.
