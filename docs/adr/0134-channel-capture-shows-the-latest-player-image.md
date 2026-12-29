# 0134 — A Channel Capture shows the latest image from its Player, one per Channel

Status: accepted (2026-12-23, owner; ClickUp `14ynqxzkb79`). Proposed 2026-12-01; revised 2026-12-23 in a two-round
grilling session, because the platform had moved on (see "Revised 2026-12-23"). Core and ThunderOne may start. The
Player does not reach production before the gate below passes. Amended 2026-12-29 by the owner: a screen whose Player
cannot send images looks as it did before (decisions 15, 16 and 18).
**Workspace:** media
**Amends:** ADR 0035 §Remote Operations (the screenshot bullet) and its Consequences (screenshot
retention and the screenshot-interval policy setting), for the Channel Capture only. ADR 0138 §2 and §13 (a screen's
row also shows its Channel Capture).
**Builds on:** ADR 0143 (Now playing in the Channel panel), Thunder_Core ADR 0038 and 0041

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

### Revised 2026-12-23

- **YouTube live airs** as a Web Asset, drawn by WebView2 and not by mpv. The first version asked for a new look at
  privacy when that happened.
- **Media is moving out of Core** into a service that has no service role key and signs Storage URLs with the user's own
  token (Thunder_Core ADR 0041).
- **The Channel panel was rebuilt** (ADR 0143) and keeps a place for this image right under Now playing.
- **Production, 2026-12-23:** about 75 Active Channels with an online Windows Player and 10 with an online Android one.
  8 Active Channels are 1080×1920.
- **Core's `poll_now` works on develop; the installed Player cannot receive it there** (2026-12-23, Player 1.1.1). A
  listener that joined the Player's topic on develop received both signals within a second. The Player ignored four, and
  develop's Realtime log showed no connected users while it was polling. Its config was set to develop with the app
  closed and stayed that way; about two seconds after each of two starts, `ServerUrl` and both Realtime values were back
  to production. `SignagePlayer.dll` contains a method named `ApplyProductionPlaybackSettings`, the likely cause; its
  code was not read. The Settings screen can change only `ServerUrl`, until the next start. The request path therefore
  needs a Player build that keeps develop values.
  On production, 4 of the last 9 `poll_now` broadcasts were followed by an acknowledgement within 10 seconds, which
  suggests it works there but does not prove it.
- **`publish_job_targets.acked_at` moves on every acknowledgement,** so it cannot say when a Program started.

## Decision

### What a Channel Capture is

1. A **Channel Capture** is a still image of what was on screen in a Channel's display area at one
   moment, taken by the Player itself.
   - It does not show that the physical display was on or that anyone saw it. The Windows Player copies the screen
     (`CopyFromScreen`), so a window above the Player is assumed to show in the image.
   - The UI calls it "ภาพจาก Player" and never claims the content was confirmed on screen.
2. This ADR covers **phase A, checking what is on screen now**. Evidence per Program for a customer
   (history, linked to Playback Proof, exportable) is phase B, a separate decision built on this one.
3. Windows first. The contract carries nothing Windows-specific, so Android can adopt it unchanged.

### When the Player captures

4. The Player captures in three situations:
   - **On a schedule,** every 10 minutes unless the device has its own setting (decision 6).
   - **When a Program starts:** once per publish job target, 3 to 10 seconds (random) after the Player first confirms
     `playing` for it. A Program that plays every day is therefore captured at its first start only; the schedule covers
     the rest. The Player remembers which targets it has captured apart from its presented targets, which it clears when
     the timeline changes. The customer sees the result of Publish without pressing anything, and a Group does not upload in
     the same second.
   - **On request,** when it receives the payload-less Realtime broadcast `capture_now` on `player:<device_id>`. Like
     `poll_now` it grants nothing: the upload that follows is an ordinary authenticated call.
5. **At most one upload every 30 seconds, and the Player enforces it.** A trigger inside that time is not dropped: the
   Player captures once when the time is up. Dropping it could lose the image that follows Publish. The topic is
   public, so a limit in the Player also bounds forged broadcasts, and the server keeps no request state. The loop
   that captures every 30 seconds and discards the result is removed.
6. **The schedule is set per device in All devices** (the device panel of ADR 0145 since 2026-12-26; super admin): 5, 10, 30 or 60 minutes, or Off.
   - Off stops the scheduled and the Program-start captures. A request still works.
   - It is stored in `media_core.device_capture_settings`, one row per device that differs from the default, like
     `device_canvas_outputs`.
   - `media_job_poll` returns it as `capture_interval_seconds` (0 = Off) on every return path. A Player that gets no
     value uses 600. It is not returned by the upload, because a Player that is Off never uploads and could not be
     turned on again.
   - A change of this value must not restart what is playing. Saving it sends `poll_now`, as the canvas output does.
7. **Web content:** YouTube is captured like any other content. A web page that visitors can touch is not captured, since
   it can show what they typed. No screen can create one today; it needs its own decision first.
   **Nothing is captured while one of the Player's own windows is open.** Its Settings window shows the Device Token in
   plain text above the playback, and every member of the tenant can open the image. A trigger waits until the window
   closes. The Player also masks that field.
8. The image is a JPEG at quality 70 with its **longest side at 960 px**, keeping the aspect ratio. Fitting it into
   960×540 would leave a portrait screen 304×540. The size, quality and interval do not come from the old `Preview*`
   values: installed Players have those saved in their config file, and the old loop caps the interval at 10 minutes.

### Upload and what is stored

9. The Player uploads with `POST /api/core/v1/media/player/capture`:
   - The body is `image/jpeg`, authenticated by the device token like every Player route.
   - The query string carries `captured_at` (ISO 8601 with offset, from the Player's synchronized clock), `width`,
     `height`, and one `target_id` for each publish job target on screen at that moment (none when idle).
   - Core keeps only targets that belong to that device and stores them as `target_ids`. The read route turns them
     into `publications: [{ id, is_current }]`, where `is_current` means the target belongs to that Program's latest
     publish to this device. Publishing again creates new targets under the same Program, so a Program id alone could not
     tell the new content from the old.
10. The server accepts a Channel Capture only from the **Player of an Active Channel**:
    - Any other Media Device gets 404. The Player does not track Channel state; it logs the refusal at Debug level and
      keeps its schedule.
    - The tenant filter lives in the RPC, as for every plpgsql function here.
    - A `captured_at` more than 5 minutes ahead of server time is refused as invalid input.
11. Storage holds **one Channel Capture per Channel**:
    - The private bucket `channel-captures`, path `<tenant_code>/<channel_id>.jpg`. Every upload overwrites it, with a
      low `cacheControl`.
    - **Users may read, only Core may write.** One SELECT policy lets a user read the folders of the tenants they can
      enter, by the same rule as the `media` bucket: `media_upload_prefix_allowed('videos/' || name)`. There is no write
      policy, so only the service role writes.
    - One row per Channel in `media_core.channel_captures`: `channel_id` (PK, `REFERENCES media_core.channels(id) ON
      DELETE CASCADE`), `tenant_id`, `device_id`, `target_ids`, `captured_at`, `received_at`, `storage_key`,
      `width`, `height`. `device_id` and `target_ids` have no foreign key (Thunder_Core ADR 0038), so
      `media_core.device_remove()` also deletes the device's row in `device_capture_settings`.
    - Both new tables get the grant and the `svc_media_all` policy. Without the policy RLS returns no rows and no error, see `services/media/README.md`.
    - The row is upserted only when the new `captured_at` is later than the stored one, or when another Player took the
      stored one: a replaced Player with a fast clock must not block the new one. Two uploads that race can leave
      the object from one and the row from the other. The next upload corrects it.
    - No history is kept, and no sweep job is needed.
12. **ThunderOne reads images with one batch route,** `GET /api/core/v1/media/channel-captures?channel_ids=…`: the image
    data, a URL signed with the user's own token, the interval, and whether the Player supports it. The routes for
    Channels and Now & Next do not change. The new routes live in Core for now, because the Player routes do; signing
    with the user's token lets the read move to the Media Service without new rights.
13. The browser keeps a signed URL until `captured_at` changes or the URL is about to expire (one hour, like
    the covers), so a page that refreshes every minute does not download
    the same images again.

### Showing it

14. An image always comes with the time it was taken. It is labelled **"ภาพเก่า"** when it is older than twice the
    device's interval or the Player is Offline. With the schedule Off, only the second rule applies. It is shown only
    when its `device_id` is the Channel's **current** Player, and only for an **Active Channel**.
15. **Where it appears:**

    | Place | What | Without an image |
    |---|---|---|
    | Channel panel, its own section under Now playing; the cover stays where it is (ADR 0143) | image, time, request button, interval (read-only) | "ยังไม่มีภาพ" |
    | Program Detail, each screen's row | small image, time, request button | grey box with the reason |
    | Now & Next, Now playing table | replaces the Channel icon, about 64×36 | the icon |
    | Overview, Now Playing card | newest image from a Channel confirmed to be playing the Program, with the Channel's name | the cover |

    Clicking an image opens it larger in a dialog. On Now & Next and Overview an old image counts as no image.
16. **Program Detail after Publish:**
    - **An image that is current for this Program is always shown,** whatever the status. It is better evidence than a
      late or missing acknowledgement.
    - Without one, the row follows the screen statuses of ADR 0138:

      | Status | The row shows | Request button |
      |---|---|---|
      | Waiting, Downloading, Starting | grey "กำลังส่งออกสื่อ" | off |
      | Playing, File not playing | the Channel's image, labelled "ตอนถ่าย จอไม่ได้เล่น Program นี้"; "ยังไม่มีภาพ" when there is none | on |
      | Not due, Ready | grey "ยังไม่ถึงเวลาเล่น" | off |
      | Reconnecting, Unconfirmed | grey "รอจอออนไลน์" | off |
      | Error | grey "ส่งไม่สำเร็จ" | off |
      | Finished, Missed | nothing | hidden |

    - An image from an earlier publish of this Program (`is_current` false) counts as no image.
    - With a current image on an online screen the button works too. Otherwise, before Playing, it would return the
      previous content.
    - The Channel is the Active Channel that holds the Player. A target with none has no image.
17. **Request a new image:** `POST /api/core/v1/media/channels/{id}/capture-request`.
    - Anyone who can see the Channel can press it. No new permission is added.
    - It answers 404 for a Channel that is not Active. Otherwise it sends `capture_now` and returns `requested_at`, the
      server's time.
    - The UI polls for a `received_at` later than `requested_at` for up to 45 s (the 30 s limit plus the upload).
      Comparing two server times avoids browser clock skew. If none arrives it shows "Player ไม่ตอบ" and keeps the
      previous image.
    - The button is disabled for 30 s after a press and while the Player is Offline.
    - No request rows and no audit entries are kept: a request changes nothing.
18. A Player declares **`channel_capture_v1: true`** through `device-profile`. Without it customers see nothing new:
    the Channel panel keeps only the Program's cover, the Program Detail row has no image, box or button, and Now &
    Next and Overview keep the icon or cover. Only the device panel of the Player update page, which our own staff
    use, says "Player รุ่นนี้ยังไม่รองรับ". On 2026-12-29 that is every Player, so a message on every screen would tell
    customers about something they cannot act on. An older Core without the read route (404) is treated the same way.
19. All new text follows the TH/EN switch.

### Delivery

20. **Set 1:** Core, the Channel panel, Program Detail and the All devices setting, then the Player. **Set 2:** Now &
    Next and Overview. The order is Core, ThunderOne, Player; every mix of old and new keeps working.

### Gate: the black-video test

The gate blocks the **Player's production release**, not Core or ThunderOne. On one real Windows machine, for a video
and again for a YouTube live:

1. Press Ctrl+Shift+P, then open `C:\EIBIZ\adsmanager\capture_screen\screenshot.jpg`.
2. The picture is visible, not a black rectangle, and still-image Zones are right.
3. The edges are right. The first run reported a region of 1942×1222, which may be larger than the display. A wrong edge
   is recorded but does not block the release.
4. Open another window over part of the Player and capture again. Record whether it shows in the image.

| Date | Machine | Content | Result |
|---|---|---|---|
| 2026-12-23 | develop device "MacBook Pro 14\"" (a real Windows machine, per the owner), Player 1.1.1 | video | **Passed: not black.** The owner opened the file and the video is visible (11,886 bytes, 429×270). **Edges: not right yet.** The last 4 columns are black, about 18 of the 1942 px. The black rows above and below (14 each) match a 16:9 video in a 1942×1222 window. The display is 1920×1200 at 125% scaling, so the Player window is 22 px larger each way |
| 2026-12-23 | same machine | YouTube live | **Passed: not black.** The clock in the broadcast reads 07:08 GMT, after the publish. Same black strip on the right |
| 2026-12-23 | same machine | Layout with video and still-image Zones | **Passed.** All three Zones are visible and in the right place, and there is no black strip: the image is 480×270, exactly 16:9 |
| 2026-12-23 | same machine | covering window | **Not produced.** The Player window is on top by default (a setting can turn that off), so the owner could not put another window over it. Decision 1 assumes such a window would show |

**The black-video gate passed on 2026-12-23.** The capture method stays. The strip below does not block the release; it is a
separate bug for the Player team.

The strip looks like a Player window bug, not a capture bug, and it did not appear with the Layout. In the source copy of 2026-12-01, `PlayerView` gives WPF the
physical pixels of the primary display (`SelectDisplayGroup`) as if they were scaled units, so at 125% it asks for a
window larger than the display and Windows probably clamps it to 1942×1222. The LED branch divides by the DPI scale; this one does
not. If the running version does the same, playback itself loses about 22 px on the right and bottom. The Player team
must confirm it against the current version.

If either comes out black, the Windows capture method changes (mpv's own `screenshot` composited with the WPF layer, or
the Desktop Duplication API), and this ADR records which. The Core and ThunderOne
contracts stay the same.

## Amendment to ADR 0035

For the Channel Capture only:

- **A capture request is not a Command.** Capturing twice is harmless, there is no result to report,
  and nothing needs at-most-once execution. A Realtime poke replaces the polled command queue for it.
  It still keeps 0035's rule that nothing connects inward to the device, since the Player makes the
  authenticated call. Commands that do need a `command_id` (restart) still follow 0035.
- **No signed upload target.** The image is under 100 KB. One authenticated `POST` through a Player
  route is simpler than issuing a signed target per request, and the Player never learns a Storage
  path.
- **30-day screenshot retention** moves to phase B. Phase A keeps one overwritten image, so it adds no destructive job.
- **The screenshot-interval policy setting** becomes one value per device (decision 6), not a policy with levels.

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
  uploads. Once per Program start does not.
- **Only a button on Program Detail.** Pressed right after Publish it returns the previous content.
- **A "request every screen" button.** The Program-start capture already brings one from each screen.
- **One interval for every device, returned by Core.** Smaller: no table, route or setting. The owner wants it set per
  device in All devices, and Off for a single screen.
- **An interval fixed in the Player.** If production is under load, slowing it down would need a new build on every
  screen.
- **A bucket only the service role can read.** The Media Service has no such key, so the read could not move there.
- **Put the image into the Now & Next and Channel answers.** Both reads have just moved to the Media Service, and one
  batch route serves all four places.
- **Enforce the request cooldown on the server.** It needs request state (a column or a table) that
  serverless routes cannot keep in memory. It also leaves forged broadcasts on the public topic
  unbounded, which the Player-side cooldown bounds.
- **Have the app decide whether it may upload.** The server already knows which Device is a Player of
  an Active Channel. Duplicating that in the app adds state that can disagree with it.
- **"Screenshot" or "Screen Capture" as the term.** "Screen" is ambiguous between Channel and Media
  Device in `CONTEXT.md`. "Snapshot" already means the Publication snapshot.

## Consequences

- Work spans three repositories:
  - Thunder_Core: bucket and policy, two tables, the upload, request, batch read and interval routes, and one new field
    in `media_job_poll`. `player-update/all-devices` also returns the interval, and that read has moved to the Media
    Service.
  - Windows Player: three triggers, the 30-second limit, upload, capability, new size.
  - ThunderOne: four places and the All devices setting.
- A member can open the image files of their tenant in Storage directly. They can already see them in the panel.
- A Player whose Realtime connection is down still uploads on schedule and at Program start; only the request fails.
- Upload volume is about 14 MB per Player per day at 10 minutes, and twice that at 5. Storage stays flat. Calculated,
  not measured.
- When a never-used Channel is hard-deleted (ADR 0122), its row goes by cascade and its object stays until a later
  cleanup. A Tombstone keeps both, and no screen shows them.
- Changing a tenant's `tenant_code` cuts its users off from the images until the next upload, as it already does for the
  `media` bucket.
- Android can adopt the same contract later. Until then its Channels read "not supported".
