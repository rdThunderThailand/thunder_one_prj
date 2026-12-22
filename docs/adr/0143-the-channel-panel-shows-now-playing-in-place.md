# 0143 — The Channel panel shows Now playing in place

Status: accepted (2026-12-22, owner; ClickUp `14ynqxzkcxj`)
**Workspace:** media
**Builds on:** ADR 0084 (Now & Next), ADR 0134 (Channel Capture, proposed)

## Context

The Channel side panel had a disabled "Open Live View" button and a small Now Playing block read once per
page load. People open the panel to ask one question: is this screen playing what it should, right now?

## Decision

1. The answer lives **inside the panel**. There is no Live View window, and the disabled button is removed.
2. The panel uses Now & Next's data, status words (`Live`, `Scheduled`, `Playback stale`) and next-Program
   rule. It adds no endpoint and no rule of its own.
3. It reads again every 60 seconds while the tab is visible. The same answer updates the Player health in the
   Channel table and tiles, so one page never shows two health values for one Channel.
4. When a later read fails, the last answer stays with the time it is from. Only a first read that fails
   replaces the block, with a retry.
5. The picture is the Program's cover, and the panel says so. A real picture from the Player is ADR 0134's
   section, which goes right under Now playing.

## Not chosen

- **A Live View window (option B).** Larger picture, but it hides the Channel list and repeats what the panel
  can already show. Worth another look when ADR 0134 gives it a real picture to enlarge.
- **The name "Live View" for this block.** It promises a live picture that does not exist.

## Consequences

- `/media-workspace/channels` asks for Now & Next once a minute instead of once per visit.
- The panel on Channel Groups, which always said nothing was playing, now shows the real answer.
