# Implementation decisions

- Resolve bundled illustrations in the shared renderer by card number. This
  also covers any fallback face assembled from a saved layout.
- Keep legacy pictures in stored records and exclude them from presentation.
  A database upgrade would add risk to unrelated saves without improving the
  fixed-deck behavior.
- Keep card identification separate from the image so loading failures and
  non-color marking remain usable.
- Ship only artwork approved for redistribution. Verify the complete numbered
  set before closing the release acceptance checks.
