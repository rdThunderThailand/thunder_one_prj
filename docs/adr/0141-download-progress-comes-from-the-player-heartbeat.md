# 0141 — Download progress on Program Detail comes from the Player heartbeat, counted in bytes

Status: accepted (2026-12-22, revised 2026-12-24 to count bytes and to fit ADR 0144; design approved by the owner;
the player team built the contract in Player 1.3.0, 2026-12-25; decision 5 covers a screen that already plays since
2026-12-25)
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
- The player acknowledges `downloading` once per file (once per target and round since Windows 1.2.2). The web hides a
  percent older than the last acknowledgement, so the number is often hidden.
- The job payload carries no file size, so the player cannot weigh files by bytes before it downloads them.
- Core stores the heartbeat `status` object whole in `assets.player_status` and replaces it on every beat.

ADR 0138 removed the old bar because it read 100% while the only screen had been silent for about 18 hours.

## Decision

1. **The Player reports `status.download` in the existing heartbeat:** `target_id`, `files_done`, `files_total`,
   `bytes_done`, `bytes_total`. It is sent only while files download. No new endpoint. `sync_status` stays.
2. **Progress is counted in bytes:** `bytes_done / bytes_total`. The jobs payload adds `file.file_size_bytes`: the size
   of the object the Player downloads, read from `storage.objects` by bucket and served storage key. A finished file
   counts as that size and the current one as the same size times its downloaded share, so a wrong size cannot stop
   the bar inside a file. If a file of the target has no size, the Player leaves both byte fields out and the web uses
   `files_done / files_total`.
3. **Core returns it per target.** `media_publication_get` adds `download` to `targets[]` only when its `target_id` is
   that target, so one Program never shows another Program's progress.
4. **Core sets the pace.** The heartbeat response adds `next_heartbeat_after_seconds`: 15 when the beat carried
   `download`, otherwise 60. A Player that gets no value uses 60. The jobs loop waits for the downloads, so this
   standalone heartbeat is the main report during a download. A Realtime poke can still start a jobs poll in between;
   that beat carries `download` too. The rest of the time the beat travels with jobs (ADR 0144).
5. **The bar shows only what is known:**
   - Waiting for the screen: text, no bar.
   - Downloading: one bar per screen with "1 of 5 files" as its text, and one bar for the Program, the mean of its
     screens. A screen that has all files counts as 100 and a waiting one as 0. Offline and failed screens are left
     out, and the text says how many. So is a screen that has no job because the Program is outside its hours: it
     takes no files before the next start, and the bar would stand still until then (2026-12-25).
   - A screen that already plays keeps its bar while `download` says files are missing. Player 1.3.1 plays from its
     first file on and acknowledges `playing` then: on Staging a screen with 1 of 3 files, 58% of the bytes, counted as
     complete and its bar was gone (2026-12-25). So `playing` means "has every file" only when the Player reports no
     download, or one with `files_done` equal to `files_total`. The row reads "playing, 58% downloaded", the headline
     stays "playing", and "screens with files" does not count it yet. A Player that sends no `download` is read as
     before.
   - The number belongs to a screen's row when `target_id` matches. It is not compared with `acked_at`, because the
     Player before 1.2.2 acknowledges once per file and today's percent disappears for that reason.
   - A downloading screen without `download` (an older Player, or a new one before its first beat) has no bar. The
     Program bar starts when every downloading screen has a number; until then "1 of 2 screens have the files". Once
     shown it stays, and a screen without a number counts with its last one, or 0.
   - Offline: no bar. The old number is not kept on screen.
   - The Program bar never reads 100% before every screen has confirmed its files, and it goes away after that.
   - The bar is brand blue with moving stripes, not the violet of the "sending" status, and glides to each new number
     over 2 s. A screen reports about every 16 s, so a still bar looked stuck. The owner chose it from three drafts
     (2026-12-29). The dot and the text of the row keep their status colour.
   - "Files complete" is the time of the Player's download report, sent once when all files are down. The target's
     `acked_at` moves with every `playing`, so it was up to a day off on Staging (2026-12-29). Without a report the time
     is left out for a screen that plays.
6. **The page says first that it can be closed,** because the screens continue by themselves.

## Rejected

- **A bar from today's `sync_status`.** It restarts for every file and is often hidden.
- **Progress in the acknowledgement route.** An acknowledgement records a change of state. Progress changes all the
  time and may be lost without harm.
- **Counting files** (the first version of this ADR). Files in one Program differ too much in size: with one 800 MB
  video and four 1 MB images the bar needs minutes to reach 20% and then jumps to 100%. On production, 59 of the 206
  Programs with several files published in the 30 days before 2026-12-24 had a largest file at least 10 times the
  median.
- **The size stored in `public.files`.** It is the size of the uploaded original, but a transcoded video is served as
  its rendition. It equals the served object for 950 of 1,184 files; the others are 0.06 to 13 times as large.
- **A rendition size column.** The read is simpler, but the transcode worker and its finalize function must change and
  old rows need a backfill. Take it if the join below makes the poll too slow.
- **Supabase Realtime.** Faster, but the Player's channel is public, the web has no subscriber, and a page opened
  later would not see the last value.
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
- Core needs one migration for three functions: `media_job_poll` (file size), `media_heartbeat` (response) and
  `media_publication_get` (read). On develop the bodies are in `media_core` and `public` only wraps them;
  production still has them in `public`.
- `media_job_poll` gains one Storage lookup per file on every poll. On production 26 sizes took about 20 ms on a
  first read and 7 ms on the next (2026-12-24). Measure the whole poll on develop before the release.
- The Android player was read only from a copy of 2026-08-24, where no percent was found. Its team must confirm.
