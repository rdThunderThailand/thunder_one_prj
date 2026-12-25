# 0144 — The Player heartbeat travels with jobs, and playback goes in batches

Status: proposed (2026-12-24; design approved by the owner; the player team built the contract in Player 1.3.0, 2026-12-25)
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

1. **Playback is sent every five minutes** and once at start, oldest first, at most 500 entries per request and 20
   requests per round. It stays a separate request. The queue on disk holds 50,000 entries or 7 days if new entries are
   appended to the file, and 10,000 if the Player still rewrites the whole file each time. `played_at` never changes on
   a resend, because it is part of the key that removes duplicates.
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
6. **A batch that cannot be sent never blocks the others.** The Player parks it and sends the rest first. It parks a
   batch after three rounds in a row without a 2xx, 400 or 422 while jobs still succeeds, or when splitting it reaches
   the 20 requests. Parked entries are retried after the main queue in each round and are dropped only by the size and
   age limits. Order does not matter to the server: rows are deduplicated, sorted and totalled by `played_at`.

## Rejected

- **Only removing the send after each item.** The Player also sends the queue after almost every jobs poll, so playback
  drops to about five requests in five minutes instead of one. It is a good first step if the rest takes longer.
- **Playback inside jobs.** It saves less than one dollar a month more, and a bad log could cost the screen its jobs.
- **`media_job_poll` marks the screen online and the heartbeat drops to every five minutes.** It needs a migration, the
  device figures get five minutes old, and it still sends more requests (7 against 6 every five minutes).
- **No limit on requests per round.** With one bad file in a loop of five, splitting 500 entries takes 647 requests.
- **The limit without parking.** In a simulation, 10,000 bad entries hold back new ones for 1,428 rounds, about five
  days. With parking it is 20 rounds.
- **Halving the batch on 404 in the Player.** If the route were missing, the Player would throw away its whole queue.

## Consequences

- About 151,000 requests a day once every Windows screen has the new Player (calculated, Android unchanged).
- Playback Proof is up to five minutes late. A log is filed under the Channel the screen has when the log arrives.
- A late batch reaches the daily totals of a day two or more days old at the next 01:30 rebuild. After about six days it
  is missing from the totals but still listed.
- New entries are appended to the queue file. Removing sent entries writes a temporary file and renames it.
- Both Core (production today) and the Media Service (develop, Staging) need the jobs body.
- Old and new Players and servers work together in every mix.
