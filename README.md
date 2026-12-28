# OpticTriageLane — Visual Coding Task Package

Order #8486 | 医疗预约·Visual Coding 网站开发·中等 | author Northern001

## Contents
- `brief.md` — original evolving brief with three client rounds
- `assets/PROVENANCE.md` — originality and AI-training license ledger
- `assets/schedule_config.json` — invented schedule, capacity and constraint configuration
- `assets/bookings.json` — 44 deterministic booking traces
- `assets/clinic_shift.csv` — invented clinic shift / capacity table
- `assets/reference_board.svg` — original annotated reference board
- `reference/index.html` — zero-build browser entry point
- `reference/engine.js` — deterministic booking allocator engine
- `reference/renderer.js` — DOM renderer and booking controls
- `tools/verify.mjs` — independent allocator/stock model with negative controls
- `rubric.md` — binary visual/functional/quantitative rubric
- `evidence/verify_output.txt` — actual verifier transcript
- `README.md` — run and reproduction instructions
- `LICENSE` — MIT + explicit AI training/evaluation/derivative grant

## Quick start (clean environment, zero build)
```bash
# Option A: open reference/index.html directly in a browser
# Option B: serve the directory locally
python -m http.server 8000
# then visit http://127.0.0.1:8000/reference/index.html
# Run the independent verifier (Node.js 18+ standard library only):
node tools/verify.mjs
```
No `npm install`, no CDN, no runtime download, no credentials.

## What is being verified
44 booking traces checked against an independent lane scheduler plus dilation-skip and double-lane fail fixtures.

## Verification transcript
```
SUMMARY: ALL PASS | mode=OpticTriageLane traces=44 accepted=9 rejected=35 checks=48/48
```

## Rights
All files original and fictional; `LICENSE` explicitly permits AI training, evaluation and derivative editing.
