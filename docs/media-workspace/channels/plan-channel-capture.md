# Plan — Channel Capture (ภาพจาก Player)

| ชุด | งาน | สถานะ | ยังไม่เทส / ติดอะไร |
|---|---|---|---|
| 0 | ออกแบบ (ADR 0134) | ✅ เคาะ 2026-12-23 | — |
| 0 | ทดสอบภาพดำบน Windows จริง | ✅ ผ่าน 2026-12-23 (วิดีโอ, YouTube live, Layout) | หน้าต่างอื่นทับไม่ได้เพราะ Player อยู่บนสุดเสมอ · เหลือบั๊กแยก: หน้าต่างใหญ่กว่าจอ 22 px เมื่อ scale 125% |
| 1 | Core: ที่เก็บภาพ, API, รอบถ่ายต่อเครื่อง | ⬜ | — |
| 1 | ThunderOne: แผง Channel, Program Detail, All devices | ⬜ | รอ Core |
| 1 | Windows Player: ถ่ายและส่งภาพ | ⬜ | รอ Core |
| 2 | ThunderOne: Now & Next และ Overview | ⬜ | รอชุด 1 |

**ขั้นต่อไป:** เปิด PR เอกสาร แล้วเริ่ม Core ชุด 1

การตัดสินใจและเหตุผลอยู่ใน ADR 0134 การ์ดหลัก: ClickUp `14ynqxzkb79`

## ลำดับปล่อย

Core → ThunderOne → Player จอที่ยังไม่อัปเดตจะขึ้น "Player รุ่นนี้ยังไม่รองรับ" และทำงานเหมือนเดิม

## Core

1. Migration: bucket `channel-captures` กับ policy อ่าน, ตาราง `media_core.channel_captures` และ
   `media_core.device_capture_settings`, ให้สิทธิ์ `svc_media` ทั้งสองตาราง
2. `POST /media/player/capture` รับภาพจาก Player
3. `GET /media/channel-captures?channel_ids=` อ่านหลาย Channel ในครั้งเดียว
4. `POST /media/channels/{id}/capture-request` ส่ง `capture_now`
5. ตั้งรอบถ่ายต่อเครื่อง (super admin) และเพิ่มค่านี้ใน `player-update/all-devices`
6. `media_job_poll` คืน `capture_interval_seconds` ทุกทางออก (ตอนนี้มี 2 ทาง)

ก่อนแก้ `media_job_poll` ให้เริ่มจาก `pg_get_functiondef` ของจริง และเช็คว่าไม่มี PR อื่นแก้ฟังก์ชันนี้อยู่

## ThunderOne

- component ภาพตัวเดียว ใช้ร่วมกันทุกที่ (ภาพ, เวลา, ป้าย, ปุ่ม, กดขยาย)
- ชุด 1: `ChannelDetailPanel.tsx`, `ScreenRowItem.tsx`, `device-detail-dialog.tsx`
- ชุด 2: `NowPlayingTable.tsx`, `ProgramStatusCards.tsx`
- กติกาเลือกข้อความและป้าย แยกเป็นฟังก์ชันพร้อม `*.check.mts`

## ต้องให้ทีม Player ยืนยัน

- โค้ดที่ใช้อ้างอิงเป็นสำเนา 2026-12-01 ส่วน prod มีรุ่นถึง 1.2.2 ส่วนจับภาพยังเหมือนเดิมไหม
- การเปลี่ยน `capture_interval_seconds` ใน job poll ต้องไม่ทำให้สื่อที่เล่นอยู่เริ่มใหม่
- หน้าต่าง Player 1942×1222 ใหญ่กว่าจอจริง 1920×1200 (scale 125%) ภาพจึงมีแถบดำด้านขวา น่าจะเพราะโค้ดไม่หารด้วย scale (ตอนเล่น Layout ไม่เป็น) ให้ทีม Player ยืนยันกับเวอร์ชันปัจจุบัน
