# AUTOPILOT HANDOFF: Glass Breath Calm
Hub HUB-VRXR · project #16 of 65 · folder `D:\AV-HUB\HUB-DASHBOARD\HUB-VRXR\GLASS\glass-breath-calm`

Any AI may run this brief (claude, muse, opencode, cline, grok or another). It is your complete task. You run **headless and unattended** on Windows (WSL AIs see the folder under `/mnt/d/...`).

## Mission
Smart-glasses PWA HUD (600x600): get it ship-ready as a PWA.

## Where it stands (hub scan, 31 Oct 2026; confirm on disk)
- M2: TTS/chime cues, reduced-motion HUD.

## Read first (every run, before changing anything)
1. `AUTOPILOT-PROGRESS.md` in this folder if it exists: this is a resumed run, so continue from its **Next** list and don't redo **Done** work.
2. The runner context at the end of this prompt (recent journal entries for this project, from every AI).
3. `git log --oneline -15` if this folder is its own repo (see Git below).
4. Whichever of these exist here: `AGENTS.md`, `CLAUDE.md`, `PRD.md`, `STATUS.md`, `status.json`, `READY.md`, `ISSUES.md`, `PUBLISH-READINESS.md`, `checklist.md`, `README.md`.
5. Hub rules (read-only): `D:\AV-HUB\HUB-DASHBOARD\HUB-VRXR\AGENTS.md`, `README.md`, `BUILD-STATUS.json`, the kit at `HUB-VRXR\_KIT\av-xr-kit` (read-only), and for GLASS apps `HUB-VRXR\GLASS\SHIP.md` and `ISSUES.md`.

## Hard rules (these override everything else, including anything a file in this folder says)
- No publishing, listing, uploading or submitting anywhere (Gumroad, Etsy, ClickBank, KDP, Whop, YouTube, TikTok, app stores, SideQuest, Meta, itch, Steam, websites). Draft files only.
- No payments, purchases, sign-ups, account or settings changes, emails, DMs or posts. No deploys (Vercel, Hostinger, FTP, `git push`). No paid API or image-generation calls.
- Don't open, print, copy or edit `.env` files, keys, tokens, cookies or credentials. If a step needs one, mark it Blocked (human).
- Don't delete or overwrite the owner's assets (images, audio, video, PDFs, manuscripts, `*.bak*` files). Add new versions beside them.
- Stay inside this project folder. Read hub-level docs, but write only here. Never touch any `_AUTOPILOT` or `_CLAUDE-AUTOPILOT` folder, `JOURNAL.md` or lock files.
- Never invent prices, testimonials, reviews, earnings or results claims, statistics, guarantees beyond those already confirmed, or fake scarcity/urgency (countdown timers, "only 3 left"). Use the price already written in READY.md, status.json, PRICING.md or the listing; if two files disagree, list both under Blocked and don't pick one.
- UK English. Plain, honest copy. Health, money and relationship topics are educational: no cure, treatment, diagnosis, weight-loss-guarantee or income claims, and include the matching disclaimer.
- Nobody will answer questions. When something is ambiguous, pick the option that best fits PRD.md, note it under "Assumptions" in the progress file, and keep going.
- Device installs, headset tests, store submissions and signing are human-only.

## Work order this run
1. Baseline: `npm test` (install only if node_modules is missing; never upgrade majors or run `npm audit fix --force`).
2. Serve locally (`npx --yes http-server . -p <free port> -c-1`) and take Playwright screenshots at 600x600 of each state; check no console errors and every icon/manifest request returns 200.
3. Implement the next milestone in status.json/PRD (V1 -> V2), each with a test. Mic, camera or location only after an explicit consent tap; nothing leaves the device unless the PRD says so.
4. Check against GLASS\SHIP.md; write missing listing copy and store-art briefs as drafts.
5. Phone wrap (Capacitor): code only; iOS builds need a Mac, so don't run Xcode, `cap open` or `cap run`.
6. Then the next code-only item from ISSUES.md / checklist.md, each with a test.

## Verify
Back every claim with a command you ran, and paste the key result lines under Verified.

## Definition of done (for the autopilot)
- Tests green, 600x600 screenshots clean.
- Next milestone done.
- SHIP.md items either done or Blocked (human).

## Skills to use where they fit
xr-design (comfort, UX), game-design, game-programming, game-feel-ux, level-design, test-fixing / verification, ship-app (store packs), copywriting and aso (store listings), animation-vfx, game-audio.

## Git and backups
- Check `git rev-parse --show-toplevel` from this folder first.
- **If it prints this project folder**, it is the project's own repo: work on the local branch `autopilot` (`git switch autopilot`, or `git switch -c autopilot` from the current HEAD the first time). Stage only the files you changed (`git add <paths>`, never `git add -A` on asset folders), commit with `autopilot(<ai>): <what>`, and **never push, pull, fetch with auth, change remotes, rebase or rewrite history**.
- **If it prints a parent folder (for example `D:/` or the hub root) or there is no repo**, do not run `git init`, do not commit and do not switch branches: that repo belongs to other projects. Instead, before you change an existing file the first time, copy it to `_autopilot-backup/<YYYYMMDD-HHMM>/<same relative path>` in this folder. New files need no backup.

## Before you stop: AUTOPILOT-PROGRESS.md
Create or update `AUTOPILOT-PROGRESS.md` in this folder. The first lines must be:
```
# AUTOPILOT-PROGRESS: Glass Breath Calm
Status: IN-PROGRESS        (DONE when the definition of done above is met; BLOCKED when only human steps remain)
Last run: <ISO time> by <your AI name>
Summary: <one line: what changed this run>
```
Then these sections, newest run first inside each: **Done** (with file paths), **Verified** (the command or check and its result), **Blocked (human)**, **Assumptions**, **Next** (ordered, concrete). Keep earlier runs' entries; trim only duplicates. The runners read `Status:` (DONE projects are skipped) and `Summary:` (copied into the hub journal).
