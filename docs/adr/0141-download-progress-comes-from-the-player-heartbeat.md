# 0141 — Download progress on Program Detail comes from the Player heartbeat, counted in files

Status: proposed (2026-12-22; design approved by the owner, waiting for the player team to confirm the contract)
**Workspace:** media
**Ticket:** [14ynqxzr39f](https://app.clickup.com/t/14ynqxzr39f)
**Amends:** ADR 0138 §4 (no percentage and no progress bar) and §13 (percent only inside a screen's row)
**Keeps:** ADR 0138 §1–3 (the headline answers from what each screen last confirmed), ADR 0021 (`delivered` comes only
from the Publication Download Report)
**Contract:** `docs/media-workspace/player/spec-download-progress-player-contract.md`

## Context

A customer asked for a percentage bar after Publish: they cannot tell whether the files are being sent or when it
ends, and they think they must stay on the page. The ticket title says "upload", but its screenshot is Program Detail
while a screen takes the files.

Read from the code on 2026-12-22 (web `dev`, Core `develop`, Windows player copy of 2026-12-01; not run on a real
screen):

- The Windows player already sends `status.sync_status = "Downloading: 45%"`, and the web shows it as text.
- That percent describes one file. With five files it runs from 0 to 100 five times.
- The heartbeat goes out every 60 seconds, so a small file is finished before any report.
- The player acknowledges `downloading` once per file. The web hides a percent older than the last acknowledgement,
  so the number is often hidden.
- The job payload carries no file size, so the player cannot weigh files by bytes before it downloads them.
- Core stores the heartbeat `status` object whole in `assets.player_status` and replaces it on every beat.

ADR 0138 removed the old bar because it read 100% while the only screen had been silent for about 18 hours.

## Decision

1. **The Player reports `status.download` in the existing heartbeat:** `target_id`, `files_done`, `files_total`,
   `current_file_percent`. It is sent only while files download. No new endpoint. `sync_status` stays.
2. **Progress is counted in files:** `(files_done + current_file_percent / 100) / files_total`. A large file moves the
   bar more slowly than a small one.
3. **Core returns it per target.** `media_publication_get` adds `download` to `targets[]` only when its `target_id` is
   that target, so one Program never shows another Program's progress.
4. **Core sets the pace.** The heartbeat response adds `next_heartbeat_after_seconds`: 15 when the beat carried
   `download`, otherwise 60. A Player that gets no value uses 60.
5. **The bar shows only what is known:**
   - Waiting for the screen: text, no bar.
   - Downloading: one bar per screen with "1 of 5 files", and one bar for the Program, the mean of its screens. A
     screen that has all files counts as 100.
   - Any downloading screen without `download` (an older Player): no Program bar, "1 of 2 screens have the files".
   - Offline: no bar. The old number is not kept on screen.
   - The Program bar never reads 100% before every screen has confirmed its files, and it goes away after that.
6. **The page says first that it can be closed,** because the screens continue by themselves.

## Rejected

- **A bar from today's `sync_status`.** It restarts for every file and is often hidden.
- **Progress in the acknowledgement route.** An acknowledgement records a change of state. Progress changes all the
  time and may be lost without harm.
- **Counting bytes.** Smoother, but Core must first add file sizes to the job payload, including converted files. It
  can be added later without breaking these fields.
- **A fixed 15-second heartbeat in the Player.** If the database is under load, slowing it down would need a new build
  on every screen.
- **Time left.** The network at a screen varies too much for the number to be trusted.

## Consequences

- Heartbeat load rises only while screens download: 100 screens at once go from about 1.7 to 6.7 requests a second,
  500 from 8.3 to 33. These are calculated, not measured. Prod's database is small, so run a load test on develop
  before a rollout to hundreds of screens.
- If beats fail for more than five minutes, a working screen reads offline. The contract therefore forbids immediate
  retries and spreads the first beat over 0–5 seconds.
- Release order: Core, then web, then Player. Every mix of old and new keeps working; an older Player shows no bar.
- Core needs one migration for two functions: `media_heartbeat` (response) and `media_publication_get` (read).
- The Android player was read only from a copy of 2026-08-24, where no percent was found. Its team must confirm.
