# Archaeology Camp Guide

Before making changes, read `../pwa/AGENTS.md` as the shared trekm PWA baseline, revision 2026-10-27 decision set 6, including the 2026-11-01 shared controls and deployment addition. This file adds the camp-guide rules.

Shared controls were copied from `../pwa/shared/controls` at kit 1.0.0 (`shared-controls.css`, `shared-icons.svg`, `shared-chevron.svg`). The toolbox sync script does not list this repository yet, so refresh those three files from that folder when the kit changes. Do not load them from the network.

## What this app is

A local print workshop for an archaeology camp booklet, ages 9–12. The screen edits A6 pages. Children use the paper book. `Booklet PDF` builds A4 sheets that cut and fold into one nested A6 book. `window.print()` is not the booklet path.

The repository folder stays `ArcheologyCampGuide`. English says Archaeology. Portuguese says Arqueologia.

## Booklet

- Page types: cover, hieroglyph chart, Roman numerals, Mayan numerals, Morse chart (letters, digits), secret message, pyramid maze, field notes, task list, kit checklist, finds log, necklace colouring, Baal drawing, fountain lions drawing, Court of the Lions colouring, site rules, back cover.
- Field notes start with three notes, and site rules start with four rules. Both use Add line, up to 20, the same as the task list, kit checklist, and finds log. A saved field-notes page that still has `n1`, `n2`, and `n3`, or a rules page that still has `r1` to `r4`, moves those fields into the line list. Each field note is one line. A note that wraps onto a second line blocks the PDF. Field notes keep the blank writing lines in the space under the notes. A line that runs past the page blocks the PDF.
- The starter book has 16 pages, in this order: cover, site rules, task list, kit checklist, secret message, two pyramid mazes, field notes, finds log, necklace, Baal, fountain lions, hieroglyph chart, Roman numerals, Mayan numerals, back cover. Morse charts and the Court of the Lions colouring stay in Add page. Export pads with blank pages to a multiple of 8. Blanks are not editable pages.
- The cover prints `images/cover.png` on the page. The ground is transparent, so the page colour shows around the picture. The title, date, and tagline sit in the top quarter, where the picture leaves the sky clear.
- Booklet pictures live in `images/`. Letter pictures live in `images/hieroglyphs/`.
- The necklace page prints `images/necklace.png`: black lines on a white ground. A booklet that has never had that page receives one, before the site rules.
- The Baal page prints `images/Baal_direito.png`: black lines on a white ground.
- The fountain lions page prints `images/court_of_lions_detail.png`: black lines on a white ground.
- The Court of the Lions page prints `images/court-of-lions.png` turned 90 degrees clockwise, black lines on a white ground. The starter leaves it out. A saved booklet that has never had that page, and has no `lionsKept` flag, still receives one before the site rules.
- `booklet.paper` is `white`, `sand`, or `sky`. Missing means white. Every page, including the blanks, uses that colour. The pages list changes it.
- Settings can put `images/laura.png` (from `images/LauraExploradora2D.png`) in the top right of every page except the cover and the back cover, including the blank pages. It starts off. The PDF keeps the transparent ground.
- The back cover has no page number. It prints Laura centered, at half the page width, and `images/Belzoni_sign.png` below her. The picture keeps the horizon and the reflection of the feet. The sign board carries the `thanks` field. Until it is edited, the seed `back.thanks` reads “Thank you for coming to my party!” in English and “Obrigada por terem vindo!” in Portuguese. A saved back cover with no `thanks` field receives that seed.
- Each A4 side holds four A6 pages (105 × 148 mm) and a 1 mm cut gap. Pages are not scaled. Pages have no printed outline, so one cut through that gap separates the sheet.
- Sheet `s` uses page step `4s`: front `N-k, 1+k, N-2-k, 3+k` and back `2+k, N-1-k, 4+k, N-3-k`, with `k = 4s`. A step of 2 repeats pages after the first sheet, so it is not used.
- Print help: duplex, flip on the long edge, cut the gap, fold each half on the vertical centre, tuck the lower half into the upper half, and tuck later sheets inside earlier ones.

## Codes

- Every user-written field stores plain text plus `plain`, `hieroglyphs`, or `morse`.
- The PDF prints the code. Show words is screen-only and starts off each visit.
- The hieroglyph chart page prints `images/hieroglyph-chart.png` as it is, with the sample word and its code underneath. Other hieroglyph fields use the pictures in `images/hieroglyphs/`, one file per letter. Not a scholarly transcription. Morse is ITU.
- The Roman numerals page prints `images/RomanNumerals.png` as it is, with the sample number and its numeral underneath. The sample is a whole number from 1 to 3999. Any other character has no numeral and blocks the PDF.
- The Mayan numerals page prints `images/mayan_numerals.png` as it is, with the sample number and its numeral underneath. The sample is a whole number from 0 to 19. Zero is a shell, the ones are dots, and each five is a bar. Any other character has no numeral and blocks the PDF.
- Spaces round-trip. Sentence marks `. , ? ! ' " - / ( )` stay visible in hieroglyphs and are not warnings. Digits and Portuguese accents have no hieroglyph, so they become an empty box and block the PDF. Morse encodes digits and those marks; accents still block.
- Chart samples always print the word and the code together.
- Export is refused while any field overflows its slot or still has a character with no sign. Nothing is scaled to fit.

## Mazes

A new maze is a seeded pyramid. Sizes are 9×10, 18×20 (about 4× paths), or 27×30 (about 9× paths). The page stores `mazeSize`, the mask, and the walls. An arrow under the entrance marks the start, and a small chest marks the goal. Duplicate keeps that grid. New maze asks first, then replaces the paths and keeps the title and size. New mazes, in the header before Undo, replaces every maze at the size already stored on that page and does not ask.

## Storage and backup

- `localStorage` keys `acg.booklet.v1` and `acg.prefs.v1`. No account, no upload.
- Backup file: `{ app: "archeology-camp-guide", schema: 1, booklet, preferences }`. Preferences are language, card collapse, and the corner picture. Import previews the page count, Restore preferences starts checked, and a failed write restores the previous keys.
- Limits: 48 pages, 500 characters, 20 rows, maze grid up to 27×30.
- Another window cannot overwrite silently. The banner offers reload or keep.

## Shell

- English and European Portuguese. Settings gear, then the flag language select. Same select in Settings.
- Safari 12 syntax only. No optional chaining, nullish coalescing, `replaceAll`, `Object.fromEntries`, `Array.prototype.at`, or `File.text()`.
- Version `1.3.10` is in `version.js`, `sw.js`, and the `?v=` asset URLs together.
- Page text is drawn from `js/hand.js`, a Latin-1 outline subset of Patrick Hand (SIL OFL, `fonts/OFL.txt`). The TTF is for the editor fields.
- Helper text uses one condensed family. The shared narrow font file is still unspecified, so this app does not claim that conformance.
- Dev server: `python3 -m http.server 8033` from this folder. Do not deploy without an explicit request.
- Host: https://camp.basecentral.link on Dreamhost. The checkout is `/home/basecentral/ArcheologyCampGuide`. `bash scripts/deploy.sh` publishes the allowlist in `scripts/deploy-profile.sh` into `$HOME/camp.basecentral.link`.
- `npm test` runs the node checks. iPhone 6 hardware is not claimed from those checks.

## Checks

`node tests/logic.cjs` covers codes, mazes, seeds, imposition for 8 and 16 pages, starter fit in both languages, overflow, backup, and a real PDF header. `node tests/version.cjs` checks the version string, that service-worker assets exist, and that the deploy allowlist includes them.
