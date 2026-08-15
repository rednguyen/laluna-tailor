Drop the shared background image for the Spa + Dining combo cards here as:

- spa-dining-cover.jpg

All 15 combo cards on `/combo-package/spa-dining` use this same image. A wide/landscape
photo works best since the card is roughly square. If you upload a different file type
(e.g. `.png` or `.webp`), update `COVER_IMAGE` in
`components/DiningSpaComboCard.tsx` to match the extension. Until this file is added,
each card falls back to the plain white style — no broken image icon.
