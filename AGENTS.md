# glass-breath-calm — AGENTS.md

## 1. What it is
From `PRD.md` (no `README.md` exists): guided breathing via audio cues — 4-7-8, box, resonant and extended-exhale patterns — with an optional slow light/number HUD. Works on audio-only Ray-Ban Meta via phone companion, Frame and Android XR. No accounts; state in localStorage; not a medical device.

## 2. Stack and layout
Vanilla HTML/CSS/JS PWA, no build tools, no npm dependencies.
- Entry point: `index.html`; logic in `app.js`; styles in `styles.css`; `sw.js` + `manifest.json` (relative paths).
- `content/`, `store-art/`, `tests/` (`app.test.js`, `breath-cues.test.js`, `web.test.js`), `build.js`.
- Status sources: `status.json` (stage V2), `GLASS-LOOP-STATUS.json` (round 2), `ISSUES.md`, `PRD.md`, `BRAND.md`.
- Note: `checklist.md` still shows M2 unchecked although `ISSUES.md`/`status.json` mark M2 done — checklist is stale.

## 3. Run, build, test
- `npm test` — `node --test tests/*.test.js`. Verified 2026-10-26: **38 pass, 1 FAIL**.
  Failing test: `tests/web.test.js:106` "demo matches the application, uses a phone viewport and relative local assets" — it asserts `demo.html` is byte-identical to `index.html`, but the two files have diverged (12,381 vs 11,994 bytes). Pre-existing failure, not fixed in this pass (AGENTS.md-only task).
- `npm run build` — `node build.js`. Verified 2026-10-26: "Built 8 local assets in dist/".
No dev-server script exists.

## 4. Current state
- Git repo: yes. Remote: `origin git@github.com:AV-LAB-01/glass-breath-calm.git`. Working tree clean at time of writing.
- M1 (shell + 4 patterns + session timer) and M2 (speech/chime cues + reduced-motion HUD) done per `status.json`; M3 (Chrome ext + Android target + store listing) open.
- WebAudio chime playback is NOT implemented; cues use speech synthesis where available (`GLASS-LOOP-STATUS.json`).
- No real phone/glasses rendering, speech output or service-worker lifecycle test; demo was exercised in a Node VM with a simulated DOM.

## 5. Next 3 steps
1. Fix the `demo.html`/`index.html` divergence (or the byte-equality assertion in `tests/web.test.js:108`) so `npm test` is green again.
2. Implement the WebAudio chime path the PRD calls for (currently speech synthesis only).
3. M3: store listing packet + `store-art` check, then human device test.

## 6. Human-only
- Device test on real glasses / phone companion.
- Store/developer accounts for chosen platforms.
- Privacy review if camera/mic are ever used (PRD says none by default).
- Publishing, deploying, spending.

## 7. Rules
- Code changes follow `D:\AV-HUB\HUB-DASHBOARD\HUB-OPS\fleet\rules\PONYTAIL.md`.
- Hub rules: `D:\AV-HUB\HUB-DASHBOARD\HUB-VRXR\GLASS\AGENTS.md` (600×600 HUD, secrets never committed, human gates).
- Log changes in `BUILD_LOG.md`/`JOURNAL.md`; the wrapper appends `D:\JOURNAL.md`.
