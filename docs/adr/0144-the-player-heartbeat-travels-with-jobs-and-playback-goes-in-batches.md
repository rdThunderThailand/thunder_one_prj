# 0144 — The Player heartbeat travels with jobs, and playback goes in batches

Status: proposed (2026-12-24; design approved by the owner, waiting for the player team to confirm the contract)
**Workspace:** media
**Tickets:** [14ynqxzp6a6](https://app.clickup.com/t/14ynqxzp6a6) (playback), [14ynqxzp6a7](https://app.clickup.com/t/14ynqxzp6a7) (heartbeat)
**Amends:** ADR 0089 §6 (a 4xx batch is dropped) and the same rule and upload pace in
`docs/media-workspace/spec-playback-proof-player-contract.md`
**Replaces:** `docs/media-workspace/webos-player/spec-playback-log-batching.md` (2026-11-12)
**Related:** ADR 0141 (download progress uses the standalone heartbeat)
**Contract:** `docs/media-workspace/player/spec-download-progress-player-contract.md`

## Context

On 2026-12-24 the production Players sent 421,661 requests in 24 hours: 221,788 playback, 101,944 heartbeat and
97,929 jobs. That is about 21 per screen every five minutes. Playback is sent each time an item ends, although the
Player already has a queue on disk and the route takes 500 entries. Heartbeat and jobs run on separate timers of about
the same length.

## Decision

1. **Playback is sent every five minutes** and once at start, oldest first, at most 500 entries. It stays a separate
   request. The queue on disk holds 10,000 entries or 7 days, and `played_at` never changes on a resend, because it is
   part of the key that removes duplicates.
2. **`POST /player/jobs` takes an optional body `{ "heartbeat": { ... } }`** with the same fields as `/heartbeat`. The
   Player attaches it when the last accepted beat is 50 seconds old or more.
3. **`data.heartbeat` in the response means the beat was saved.** It holds `received_at` and `profile_required`. A
   missing key means it was not saved, by an older server or because the beat was invalid. An invalid beat never fails
   jobs.
4. **`/heartbeat` stays.** The Player uses it while files download, because the jobs loop waits for them, and whenever
   75 seconds pass without an accepted beat. After a failed standalone beat it waits 60 seconds; that rule wins, so an
   outage does not raise the load. Beats sent with jobs do not count for the wait, or a new Player on an old server
   would never fall back.
5. **An unknown `media_asset_id` in playback answers 400, not 404.** The Player isolates a bad entry only on 400 or 422,
   so a 404 blocks its queue.

## Rejected

- **Only removing the send after each item.** The Player also sends the queue after almost every jobs poll, so playback
  drops to about five requests in five minutes instead of one. It is a good first step if the rest takes longer.
- **Playback inside jobs.** It saves less than one dollar a month more, and a bad log could cost the screen its jobs.
- **`media_job_poll` marks the screen online and the heartbeat drops to every five minutes.** It needs a migration, the
  device figures get five minutes old, and it still sends more requests (7 against 6 every five minutes).
- **Halving the batch on 404 in the Player.** If the route were missing, the Player would throw away its whole queue.

## Consequences

- About 151,000 requests a day once every Windows screen has the new Player (calculated, Android unchanged).
- Playback Proof is up to five minutes late. A log is filed under the Channel the screen has when the log arrives.
- The queue file must be written to a temporary file and renamed, because it now holds more entries.
- Both Core (production today) and the Media Service (develop, Staging) need the jobs body.
- Old and new Players and servers work together in every mix.
