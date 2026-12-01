# 0134 — A Channel Capture shows the latest image its Player drew, one per Channel

Status: proposed (2026-12-01, owner decisions in a grilling session; scrutiny round 1 applied the same
day). Gate before `accepted`: the black-video test below. No implementation starts in any repository
before this ADR is accepted.
**Workspace:** media
**Amends:** ADR 0035 §Remote Operations (the screenshot bullet) and its Consequences (screenshot
retention and the screenshot-interval policy setting), for the Channel Capture only.

## Context

Aurora, the system ThunderOne replaces, uploaded screen captures from its players
(`CaptureService.uploadScreenCapture`, per `AUDIT_AuroraMediaPlayer_vs_ads_mng_window.md` in the
Windows player repo). ThunderOne has nothing an operator can look at to see what a Channel is showing.
Playback Proof (ADR 0089), the `playing` acknowledgement and the heartbeat status are all things the
Player says about itself. A covered window, a black video surface or a broken Layout still reports
as played.

Facts on 2026-12-01:

- **Windows player** (`Ads_Manager_WindowApp`, read from a source copy taken on 2026-12-01, not a
  git checkout, so no commit is cited):
  - `ScreenshotService.CaptureAndProcessAsync` already grabs the player window region with GDI
    `CopyFromScreen` and produces a 480×270 JPEG at quality 75.
  - `App.xaml.cs` runs it every 30 s (`PreviewIntervalSeconds`). There is no enable flag.
  - `ScreenshotUploadService.CaptureAndUploadAsync` throws the image away. Its TODO is waiting for
    an endpoint.
  - Video plays through mpv with `vo=gpu` in a native HWND. A screen-DC grab of a GPU surface often
    comes back black. Nobody has tested this.
- **Android player:** no capture code.
- **Thunder_Core** (`develop`):
  - No capture table, bucket or route.
  - No Player route writes to Storage.
  - Realtime pokes (`poll_now`, `player_update_available`) are payload-less broadcasts on
    `player:<device_id>` (Thunder_Core ADR 0018).
- **ThunderOne:** there is no page per Media Device. The Channel side panel (`ChannelDetailPanel.tsx`)
  shows status and Now Playing.
- **ADR 0035** decided, but never built:
  - Remote commands are polled with an immutable `command_id`.
  - A screenshot uploads to a signed target issued per command.
  - Screenshots are kept 30 days per Organization, with a policy-driven interval.

## Decision

### What a Channel Capture is

1. A **Channel Capture** is a still image of what the Player drew in a Channel's display area at one
   moment, taken by the Player itself.
   - It shows what the Player drew. It does not show that the physical display was on or that anyone
     saw it. Whether it shows other windows covering the Player depends on the capture method, which
     the gate below records.
   - The UI calls it "ภาพจาก Player" and never claims the content was confirmed on screen.
2. This ADR covers **phase A, checking what is on screen now**. Evidence per Program for a customer
   (history, linked to Playback Proof, exportable) is phase B, a separate decision built on this one.
3. Windows first. The contract carries nothing Windows-specific, so Android can adopt it unchanged.

### When the Player captures

4. The Player captures in two situations:
   - Every **10 minutes**. The interval is fixed in `AppConfig` and is not set by the server
     (`shortcut:` comment; upgrade when ADR 0035's policy resolver exists). The existing clamp of
     10–600 s in `App.xaml.cs` is raised so that 600 s is not its ceiling.
   - When it receives the Realtime broadcast **`capture_now`** on `player:<device_id>`. The broadcast
     is payload-less like `poll_now`: it grants nothing, and the upload that follows is an ordinary
     authenticated call.
   - **The cooldown lives in the Player.** It ignores `capture_now` when it uploaded less than 30 s
     ago. The topic is public, so anyone with the anon key and a device id can send the broadcast. A
     Player-side cooldown bounds both repeated presses and forged broadcasts, and the server keeps
     no request state.
   - The 30-second capture loop that discards its result is replaced. The Player captures only when
     it is about to upload.
5. The image is **960×540 JPEG at quality 70**, keeping the aspect ratio, about 60–100 KB.

### Upload and what is stored

6. The Player uploads with `POST /api/core/v1/media/player/capture`:
   - The body is `image/jpeg`, authenticated by the device token like every Player route.
   - `captured_at` (ISO 8601 with offset, from the Player's synchronized clock), `width` and `height`
     travel as query-string parameters, so the body stays the raw image on every platform.
   - The route writes the object with the service role.
7. The server accepts a Channel Capture only from the **Player of an Active Channel**:
   - Any other Media Device gets 404. The Player does not track Channel state; it logs the refusal at
     Debug level and keeps its schedule.
   - The tenant filter lives in the RPC, as for every plpgsql function here.
   - A `captured_at` more than 5 minutes ahead of server time is refused as invalid input.
8. Storage holds **one Channel Capture per Channel**:
   - The bucket is the private `channel-captures` bucket. It has **no** Storage policies at all, so only
     the service role can read or write it.
   - The object path is `<tenant_id>/<channel_id>.jpg`. Every upload overwrites it, with a low
     `cacheControl` so a new signed URL does not serve the previous image from the CDN.
   - One row per Channel in `media_core.channel_captures`: `channel_id` (PK,
     `REFERENCES media_core.channels(id) ON DELETE CASCADE`), `tenant_id`, `device_id`, `captured_at`,
     `received_at`, `storage_key`, `width`, `height`.
   - The row is upserted only when the new `captured_at` is later than the stored one. Two uploads
     that race can still leave the object from one and the row from the other. The window is small
     and the next upload corrects it.
   - No history is kept, and no sweep job is needed.
9. ThunderOne reads the image through a short-lived signed URL. The URL comes from a route that checks
   the viewer can see the Channel.

### Showing it

10. The Channel side panel gets a "ภาพจาก Player" section under Now Playing:
    - The section and its button appear **only on an Active Channel**. A Media Device can be the
      Player of several Draft or Inactive Channels, and an image there would look current while it
      belongs to another Channel.
    - It shows the Channel Capture only when its `device_id` is the Channel's **current** Player.
      After the Player is replaced it shows "ยังไม่มีภาพ" until the new Player uploads. The new image
      then overwrites the old one.
    - It always shows `captured_at`.
    - It labels the image as old when it is more than 20 minutes old (twice the interval) or the
      Player is Offline.
11. **Request a new image:**
    - Anyone who can see the Channel can press it. No new permission is added.
    - The request route answers 404 for a Channel that is not Active. Otherwise it sends
      `capture_now` and returns `requested_at`, the server's time.
    - The UI polls for a Channel Capture whose `received_at` is later than `requested_at`, for up to
      30 s. Comparing two server times avoids browser clock skew. If none arrives, it shows
      "Player ไม่ตอบ" next to the previous image (if any) with its old-image label.
    - The button is disabled for 30 s after a press, matching the Player's cooldown, and while the
      Player is Offline.
    - No request rows and no audit entries are kept: a request changes nothing.
12. A Player declares the capability **`channel_capture_v1: true`** through `device-profile`, whose
    `capabilities` object is already passthrough. Without it the panel shows "Player รุ่นนี้ยังไม่รองรับ"
    and hides the button. Today that covers every Android Player.
13. There is no per-tenant switch in phase A. The image is the tenant's own content, seen only inside
    the tenant. Revisit this when web content without a file (Thunder_Core ADR 0020) can air, because
    a live web page can show personal data.

### Gate: the black-video test

Before this ADR is accepted, run the current Windows build on real hardware while a video plays:

1. Press Ctrl+Shift+P.
2. Open `C:\EIBIZ\adsmanager\capture_screen\screenshot.jpg`.
3. Check that the video frame is visible, not a black rectangle, and that still-image Zones are right.
4. Open another window over part of the player and capture again. Record whether it shows in the
   image.
5. Repeat on a second GPU model if one is available.

If the video comes out black, the Windows capture method changes. The candidates are mpv's own
`screenshot` command composited with the WPF layer, or the Desktop Duplication API. This ADR is then
amended with the chosen method before it is accepted. The amendment states whether that method shows
covering windows, because that changes what an operator may read from the image (decision 1).
The server and ThunderOne contracts stay the same whichever method wins, but nothing is built until
the gate shows the feature is worth building.

## Amendment to ADR 0035

For the Channel Capture only:

- **A capture request is not a Command.** Capturing twice is harmless, there is no result to report,
  and nothing needs at-most-once execution. A Realtime poke replaces the polled command queue for it.
  It still keeps 0035's rule that nothing connects inward to the device, since the Player makes the
  authenticated call. Commands that do need a `command_id` (restart) still follow 0035.
- **No signed upload target.** The image is under 100 KB. One authenticated `POST` through a Player
  route is simpler than issuing a signed target per request, and the Player never learns a Storage
  path.
- **30-day screenshot retention** and the **screenshot-interval policy setting** move to phase B and
  to the monitoring policy work. Phase A keeps one overwritten image, so it adds no destructive job.

## Rejected alternatives

- **Evidence per Program in the first version** (phase B now). It needs history, a link to Playback
  Proof or the Publication, and a retention job that deletes on prod. Nobody has asked for it yet,
  and those choices are easy to get wrong without a real customer request.
- **Follow ADR 0035 as written** (command queue, signed target, 30-day history). It is correct for
  restart-style commands. Applied here it builds a queue, a results table and a retention job to show
  one picture.
- **One image per Channel and Media Device pair, cleaned by a sweep.** It gives the same display rule
  as one row per Channel with a `device_id`, plus a delete job.
- **Keep 480×270.** Too small to see which Zone is wrong or whether text is legible.
- **Capture on every media change.** It answers "did this play", which is phase B, and it multiplies
  uploads.
- **Enforce the request cooldown on the server.** It needs request state (a column or a table) that
  serverless routes cannot keep in memory. It also leaves forged broadcasts on the public topic
  unbounded, which the Player-side cooldown bounds.
- **Have the app decide whether it may upload.** The server already knows which Device is a Player of
  an Active Channel. Duplicating that in the app adds state that can disagree with it.
- **"Screenshot" or "Screen Capture" as the term.** "Screen" is ambiguous between Channel and Media
  Device in `CONTEXT.md`. "Snapshot" already means the Publication snapshot.

## Consequences

- Work spans three repositories:
  - Thunder_Core: bucket, table, capture route, request route, signed-URL route, `capture_now` sender.
  - Windows player: upload, capability, `capture_now` listener, new interval and size.
  - ThunderOne: the panel section.
- A Player whose Realtime connection is down still uploads every 10 minutes, so the panel never goes
  more than about 20 minutes without an image while the Player is online.
- On `develop`, `realtime.messages` has no partitions after 2026-10-09, so `realtime.send` drops
  silently there. Test "request a new image" on staging, or create the partitions first.
- Upload volume is about 14 MB per Player per day. Storage stays flat, at one image per Channel.
- When a never-used Channel is hard-deleted (ADR 0122), its row goes with it by cascade. Its object
  stays in the bucket until a later cleanup. It is small, and nothing links to it. A Tombstone keeps
  its row and object, and no screen shows them.
