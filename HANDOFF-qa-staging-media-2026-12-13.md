# Handoff — QA on Staging for the three Media cards (gate for Core v0.38.0 / v0.39.0)

> Generated: 2026-12-13 ~18:30 ICT
> Project: thunder_one_prj (frontend) + Thunder_Core (backend), both on **Staging**
> Session summary: release PRs for Core v0.38.0 (migrations) and v0.39.0 (code) are open as Drafts; they may merge only after QA on Staging passes three ClickUp cards. This session runs that QA.

Reply to the user in Thai. Report per card: PASS / FAIL + evidence (screenshot only where FAIL).

## Goal

Run browser QA on Staging for the three cards below, record PASS/FAIL on each ClickUp card as a comment, and report back. A full PASS lets the owner merge Thunder_Core #546 (v0.38.0 → main) and later #548 (v0.39.0 → main). You do **not** merge, mark ready, `db push`, or touch prod.

| Card | What to test | Status now |
|---|---|---|
| [ลบ Playlist/Layout จาก Trash เมื่อ Program จบแล้ว](https://app.clickup.com/t/14ynqxzp0h9) | Permanent delete of a Playlist / Layout whose Programs have all ended (by date) | qa |
| [สร้าง Channel ไม่ได้ (Multi-screen, LED 256x78)](https://app.clickup.com/t/14ynqxzp32q) | Create a multi-screen Channel and an LED Channel at 256x78 | qa, High bug on prod |
| [Media Worker: container ffmpeg รับ transcode job](https://app.clickup.com/t/14ynqxzj215) | Upload an MP4 + member invite email (steps in the card comment of 2026-12-11) | review |

**The test script for each card is already in that card's comments.** Read them first (`clickup_get_task_comments`), and follow them; do not invent a different flow. 14ynqxzp0h9 has a step-by-step script with setup and an irreversibility warning (Trash on Staging is shared).

## Current State

- Staging frontend: `https://thunderone-staging.vercel.app` (thunder_one_prj `staging`; last promotion #565 on 2026-12-11 includes #564, the Channel multi-screen/LED frontend fix).
- Staging Core: Thunder_Core `staging` branch, Supabase branch `qzyomslmrlduvwqqjnuc`. It already has all 8 v0.38.0 migrations applied **and** the Media code that v0.39.0 ships (files identical to develop).
- **Staging runs no Media Worker.** A video sitting at "converting" / "กำลังแปลง" on Staging is **expected, not a bug**. For the Media Worker card, QA checks that upload + register succeed and nothing errors; actual transcoding was verified on develop already.
- Thunder_Core #545 merged (fafd0be) 2026-12-13. #546, #547, #548 are Drafts.

## Key Constraints

- **Accounts:** the Staging DB was seeded with copies of real production users (2026-11-26). Do not sign in as a real person. Ask the user which Staging test account to use, and let the user type the password in the browser pane themselves.
- **Permanent delete is irreversible** and Staging Trash is shared with other testers. Only delete items you created for this test, named with a `zz-qa-1213-` prefix. Create your own Program/Playlist/Layout fixtures for it.
- Leave test fixtures in place unless the user says to delete them (deleting = R0, list first).
- Do not change card statuses. Comment only, Thai, plain language, before → after where useful. Mention nobody unless the user asks.
- Hard-navigating straight to a nested Media route can render an empty main area (known bug): land on Overview, then click through the sidebar.
- Browser work per CLAUDE.md: send a `model: "sonnet"` subagent with URL, account, steps, expected results; ask for PASS/FAIL with evidence.

## Next Steps

1. Read the comments of the three cards (14ynqxzp0h9, 14ynqxzp32q, 14ynqxzj215) and extract each test script.
2. Ask the user for the Staging test account (and tenant) to use.
3. Run the three scripts on `https://thunderone-staging.vercel.app` (via subagent). Channel: try a multi-screen Channel and a 256x78 LED Channel; also confirm `256x9` is still rejected.
4. Post one comment per card: what was tested, PASS/FAIL, evidence, fixtures created.
5. Report to the user: per-card result, and whether #546 is unblocked from the QA side (the owner still has to confirm the release-gate exemption on #546).

## Files / links

| Item | Why |
|---|---|
| https://github.com/rdThunderThailand/Thunder_Core/pull/546 | v0.38.0 release (migrations); "ต้อง merge ตอนไหน" lists this QA as gate 2 |
| https://github.com/rdThunderThailand/Thunder_Core/pull/548 | v0.39.0 release (Media code); same QA covers it |
| `Thunder_Core` `docs/ops/core-v0.38.0-release-prep.md` (branch `release/v0.38.0-main`) | "Verification on staging" section |
| `Thunder_Core/.docs/SESSIONLOG-v039-media-code-release-2026-12-13.md` | what the previous session did |

## Memory Pointers

- Observations: #36411 (trash-deletion QA script on 14ynqxzp0h9), #36324 (Staging Screen 04 recorded as a fake LED wall), #28580 (staging alias)
- Searches worth re-running: `staging QA trash deletion`, `channel 256x78 staging`
