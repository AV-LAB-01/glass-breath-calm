# glass-breath-calm — PRD

- **What:** Guided breathing via audio cues (4-7-8, box, resonant, extended exhale) with an optional slow light/number HUD. Works on audio-only glasses.
- **Targets:** all incl. audio-only Ray-Ban Meta (via phone companion), Frame, Android XR.
- **Effort:** Lowest (WebAudio + timer).
- **Stack:** vanilla HTML/CSS/JS PWA, no build tools (same as the other glass apps); reuse WEARABLES `shared/av-protocol.js` via BroadcastChannel `av-glass`.
- **Privacy:** no accounts; state in localStorage; camera/mic only with explicit consent and on-device processing where possible; never store faces.
- **Milestones:** M1 PWA shell + 4 patterns + session timer → M2 TTS/chime cues + reduced-motion HUD → M3 Chrome ext + Android target + store listing.
- **Source:** Muse research `../_research/GLASS-MARKET-2026-10.md` §4 (demand marked UNVERIFIED).
