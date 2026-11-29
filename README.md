# Archaeology Camp Guide

A local booklet editor for an archaeology camp. You edit A6 pages on the phone, check hieroglyph and Morse lines, and download an A4 PDF that cuts and folds into the kids’ book.

English and European Portuguese. The booklet stays in this browser. Nothing is uploaded.

## Run

```bash
python3 -m http.server 8033
```

Open `http://127.0.0.1:8033/`. Installation and offline use need that site, not a loose file.

## Booklet

Booklet PDF makes double-sided A4 sheets. Flip on the long edge, cut the gap between the halves, fold each half, and tuck the lower half inside the upper half. Later sheets tuck inside earlier ones.

## Deploy

On the Dreamhost shell, from the checkout at `/home/basecentral/ArcheologyCampGuide`:

```bash
bash scripts/deploy.sh --dry-run
bash scripts/deploy.sh
bash scripts/deploy.sh --verify
```

The default destination is `$HOME/camp.basecentral.link`, which serves https://camp.basecentral.link. The checkout stays outside that directory. Publication copies the allowlist in `scripts/deploy-profile.sh` and leaves unrelated files, including an existing `.htaccess`, in place.

## Checks

```bash
npm test
```

Patrick Hand is bundled under the SIL Open Font License (`fonts/OFL.txt`). The printed field notes use an outline subset in `js/hand.js`, regenerated with `node scripts/extract-hand.js` if the font file changes.
