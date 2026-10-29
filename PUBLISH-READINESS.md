# PUBLISH-READINESS - BreathCalm (glass-breath-calm)

Checked 2026-10-29 by file inspection, plus `npm test` and `node --check` (no install, no download, nothing published or submitted). Stage on disk: V2 (status.json, 2026-10-07).

**Target marketplace:** GlassApps catalogue (human account and submission, needs a public listing URL) plus adding the HUD URL in Ray-Ban Display Developer Mode (human, on the headset). Meta's own store does not exist yet (GLASS/SHIP.md). Apple App Store and Google Play are not targets for these folders.

## Test evidence (run 2026-10-29)
- `npm test`: 39 tests, 38 pass, 1 fail. The failure is `tests/web.test.js` 'demo matches the application': root `demo.html` must equal `index.html`, and `index.html` now carries a `<meta name="mrbd-web-app-capable">` tag (line 4) that `demo.html` does not. Looks like a hub-wide meta patch applied to index.html and dist only. One-line fix for whoever owns the patch; not changed here.
- `node --check` on app.js, build.js, sw.js and the three test files: pass.

## Present
- Web HUD: `index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.json`, 192 and 512 icons, `dist/` build, `demo.html`
- Four breathing patterns (4-7-8, box, resonant, extended exhale), selectable rounds, spoken phase cues through speech synthesis, reduced-motion class
- Store art: `feature-graphic.jpg`, `hud-still.jpg`, `icon-kit-512.png`, `listing-mock.htm`
- `STORE-LISTING.md` draft, `listing.html`, PRD.md, ISSUES.md, AGENTS.md
- Own git repo (origin AV-LAB-01/glass-breath-calm, private); AGENTS.md and source-of-truth.htm are untracked

## Missing
- `privacy-policy.html` and `terms.html` (the folder has neither; SHIP.md lists breath-calm among the shells needing one)
- Locales (English only)
- M3 in ISSUES.md: Chrome extension and Android target are not started
- Chime playback (WebAudio chime is not implemented; cues are speech synthesis only)
- Public listing URL: the AV-LAB-01 repos are private and GitHub Pages is off (SHIP.md); the live copy is on av-linux, tailnet and LAN only
- Live support contact (STORE-LISTING says a human must set it)
- GlassApps account and submission (human only)
- Device test on Ray-Ban Display and screenshots captured from the real device

## Flags (listing or draft claims against the code)
- STORE-LISTING says 'Audio cues'. The code speaks each phase through the browser's speech voice when one exists, and plays nothing otherwise. status.json mentions 'chime' but GLASS-LOOP-STATUS says it is not built. Say 'spoken cues', not 'chime'.
- Listing screenshot caption 3 'No mic or camera' is supported: no getUserMedia in the source.
- 'Not a medical device' appears on the HUD; keep it in any store copy.

## Single next human step
Write and host a privacy page, then wear it on Ray-Ban Display (Developer Mode URL) to check the 600x600 layout and speech output.
