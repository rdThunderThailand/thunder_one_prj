# 0145 — Players are updated from one page that starts from the devices

Status: accepted (2026-12-25, owner, on the before/after mockup; ClickUp `14ynqxzruh3`)
**Workspace:** media
**Amends:** ADR 0142 decision 1 (the device modal becomes a side panel). Its other decisions stay.
**Replaces in Thunder_Core ADRs:** the description of One's screens in ADR 0028 §11 (separate pages, "Merge the Test group
page … as a tab: not chosen") and in ADR 0029 decision 4 and amendment 1 (the Rollout page). Core's behaviour is unchanged.
**Needs:** Thunder_Core ADR 0039 for decision 3; a new Core ADR for decisions 7 and 8.
**Plan:** `docs/media-workspace/player/plan-player-update-page.md`

## Context

Updating a screen takes four pages today: Player releases (files), All devices (the fleet), Update group and Rollout. None
of them answers the question our staff starts with: which screens can I update now, and to what? On production on
2026-12-25 there were 275 devices. 15 were ready for 1.1.1, and no page said so. A version can be set in three places
(group, rollout, one device) and no page says which one wins.

Staff also asked for two things that do not exist: a note on what each version is, and several installers under one version
number (Windows, old Windows, Android, or a named test build).

## Decision

1. **One page, three tabs.** `/media-workspace/player-releases`, titled "อัปเดต Player", in Thai, super admins only:
   **เครื่อง** (default), **เวอร์ชัน** and **อัปเดตอัตโนมัติ**. `all-devices`, `pilot` and `rollout` redirect to the matching
   tab. Everything those pages can do today stays reachable.

2. **The devices tab starts from a version and sorts every device into one of four groups.** The version is an approved
   one, the newest by default. First match wins:

   | Group | A device is here when |
   |---|---|
   | ยังอัปเดตไม่ได้ | it cannot update by itself, with one of six reasons and what to do about it |
   | เพิ่งส่งไป | the version that applies to it is the chosen one or newer, and it is on its way, failed, or was confirmed in the last 48 hours |
   | ใช้ X ขึ้นไปแล้ว | it runs the chosen version or a newer one |
   | พร้อมอัปเดต | everything else, so it can be ticked |

   A device "can update by itself" when Core would accept a version for it (Core ADR 0039 decision 5) and it is neither
   unregistered nor retired; Core does not check the last two. The version a device runs is the higher of its last update
   check and its device record: a device can report a new version in its heartbeat days before, or without, an update check.
   A device still busy with an older version is ready for a newer one, so a fix can follow a bad release at once.

3. **One send button; the page picks the route.** A device takes its version from the first of these it belongs to: its own
   version, the update group, the rollout. It does not fall through when that one has no version, is paused or was withdrawn.
   This is what `player_update_check` does today; the third tab shows it in that order. A send does one of these:

   | Chosen version | "Keep these devices in the update group" | What is sent |
   |---|---|---|
   | the group's version, group not paused | offered, on by default | on: clear the device's own version, then add it to the group. Off: set the version on the device |
   | any other | not offered | set the version on the device |

   A send reaches only the ticked devices. The group's version changes only in the third tab, which says how many devices
   get it. A device with its own version stops following the group (ADR 0142 decision 7), so the dialog says how many group
   members would leave it, links to the third tab, and the third tab counts the devices with their own version.

4. **Sending to more than 20 devices warns and does not block.** The dialog lets staff pick one Tenant and send
   to its ticked devices first. The page does not know which Tenant is ours for testing; the person sending chooses it.

5. **A device opens in a side panel, not a modal,** so staff can go through the list without closing it. The panel holds
   everything ADR 0142 put in the modal, plus a side-by-side list of what the current and the chosen version support, and
   the device's update history from the Rollout page.

6. **Support is measured, the description is a note.** What a version supports comes only from what devices on that version
   reported (ADR 0142 decision 4). The description never says a feature is or is not supported, and nothing is computed
   from it.

7. **A version has one optional description,** at most 500 characters, shared by all its installers. It is written when the
   version is added, can be changed later in the versions tab, and shows wherever a version is chosen.

8. **A version holds one or more named installers.** Rules:
   - The kind of device (Windows 10 1809 or later, Windows 10 1607–1803, Android) decides which installers are possible.
     Staff cannot choose one of another kind.
   - The first installer of a kind added to a version is its **main** one. Every device of that kind gets it unless it was
     set to another. What happens when the main one is not approved or is withdrawn is the open question in
     the plan.
   - A device remembers the **name** of its installer, not the file. When the next version has no installer with that name,
     the device gets the main one and the confirm dialog says how many devices this concerns.
   - Adding a version needs at least one installer. Others are added one at a time with a + box: kind first, then a name.
     Names are unique within a version.
   - Each installer is approved and withdrawn on its own.
   - A kind without an installer in a version stays on the version it has.

   Until Core and the Player can do this, the page shows one Windows installer per version and no + box.

## Not chosen

- **Keep four pages and link them better.** Staff would still have to know which of three places to set a version in.
- **Keep the modal.** It hides the list; checking ten devices means ten opens and ten closes.
- **Change the group's version from the confirm dialog, on by default** (as in the mockup). It reaches every member of the
  group, including ones not ticked, and the group holds customer screens without a cap or an automatic stop (Core ADR 0028
  amendment 5). The owner dropped it on 2026-12-25.
- **Mark a test Tenant in the settings of each environment.** One click less, but one more value to keep right in three
  places. The owner chose the Tenant picker.
- **A hard limit on group sends in Core.** The warning is enough while staff pick devices by hand. ADR 0029's cap still
  covers the rollout.
- **A version suffix per variant (`1.2.0-test-a`).** Core and the Player compare `major.minor.patch` only, and a variant
  would look like a newer or older version.
- **Remember the installer file instead of its name.** The device would have to be set again at every version.
- **A description per installer.** Staff compares versions; two texts for one number would disagree.
- **Tick boxes for supported features next to the description.** They would drift from what devices report.

## Consequences

- Decisions 1 to 6 need no Core change. On production they need Core ADR 0039, which is not on Core `main` yet, so the page
  ships after it. Two limits are accepted until Core changes: progress of group members comes from the newest 500 reports of
  the whole group, and the page learns that the rollout is closed only when a change is refused.
- On production the rollout is closed (`PLAYER_UPDATE_PRODUCTION_RING` is unset), so its section in the third tab can be
  read but a change is refused, and the page has to say that.
- Withdrawing a version leaves it set on devices that had it as their own. They get nothing until someone sends another, so
  the page treats them as having no version on its way.
- Decision 7 needs a field in Core. No table holds it today; `display_name` is the installer's name.
- Decision 8 needs Core, the Player and the Player team. Today Core allows one release per track and version, only
  `windows-x64`, and stores public files at `{track}/{version}/`, where a second installer has the
  same file names and is refused.
- **A device cannot change installer within one version.** The Player refuses the same version with another release id or
  digest (contract §5 rule 5), and Core only offers a newer version. A new choice takes effect at the next version, and the
  page has to say so where the choice is made.
- Old Windows and Android devices need one installation on site before anything can be sent to them.
- `CONTEXT.md` ("Player release pages") changes with the code.
