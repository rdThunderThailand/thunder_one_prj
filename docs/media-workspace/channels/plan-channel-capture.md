# Plan — Channel Capture (ภาพจาก Player)

| ชุด | งาน | สถานะ | ยังไม่เทส / ติดอะไร |
|---|---|---|---|
| 0 | ออกแบบ (ADR 0134) | ✅ เคาะ 2026-12-23 | — |
| 0 | ทดสอบภาพดำบน Windows จริง | ✅ ผ่าน 2026-12-23 (วิดีโอ, YouTube live, Layout) | หน้าต่างอื่นทับยังไม่มีภาพทดสอบ ADR ถือว่าจะติดมาในภาพ · บั๊กแยก: หน้าต่างใหญ่กว่าจอ 22 px เมื่อ scale 125% (ClickUp `14ynqxzrgtq`) |
| 1 | Core: ที่เก็บภาพ, API, รอบถ่ายต่อเครื่อง | ✅ บน Staging ตั้งแต่ 2026-12-25 (rdThunderThailand/Thunder_Core#672) | ยังไม่ขึ้น prod · ยังไม่มีภาพจาก Player จริง เทสด้วยจอจำลองเท่านั้น |
| 1 | ThunderOne: แผง Channel, Program Detail, อัปเดต Player | 🔄 เขียนเสร็จใน branch `feat/CU-14ynqxzkb7d-channel-capture-web` | check, `tsc`, `eslint` ผ่าน · เทสในเบราว์เซอร์กับ develop ด้วย Player จำลองผ่าน 2026-12-29 · หลังรวม #706 ดูแถวจอด้วยข้อมูลตัวอย่างแล้ว ยังไม่ได้เทสซ้ำกับ develop · ยังไม่เทสกับ Player จริง |
| 1 | Windows Player: ถ่ายและส่งภาพ | ⬜ | ยังไม่มีโค้ดใน repo ของ Player (เช็ค 2026-12-29 ที่ `e690f69`) · build แบบ `-QaEnvironmentRouting` เก็บค่า Staging ไว้ได้แล้ว · ขอวันส่ง build ไว้ในการ์ด `14ynqxzkb7e` |
| 2 | ThunderOne: Now & Next และ Overview | ⬜ | รอชุด 1 |

**ขั้นต่อไป:** merge เว็บชุด 1 เข้า `dev` แล้วขึ้น Staging หลัง Core (`rdThunderThailand/Thunder_Core#731`, `#732`)

การตัดสินใจและเหตุผลอยู่ใน ADR 0134 การ์ดหลัก: ClickUp `14ynqxzkb79`

## ลำดับปล่อย

Core → ThunderOne → Player จอที่ Player ยังส่งภาพไม่ได้จะเหมือนเดิมทุกอย่างสำหรับลูกค้า มีแค่หน้าอัปเดต Player ที่บอกทีมเราว่า "Player รุ่นนี้ยังไม่รองรับ" (เคาะ 2026-12-29)

## Core

1. Migration: bucket `channel-captures` กับ policy อ่าน, ตาราง `media_core.channel_captures` และ
   `media_core.device_capture_settings`, ให้ทั้ง grant และ policy `svc_media_all` กับสองตาราง และให้
   `media_core.device_remove()` ลบแถวรอบถ่ายของเครื่องด้วย
2. `POST /media/player/capture` รับภาพจาก Player เก็บ `target_ids`
3. `GET /media/channel-captures?channel_ids=` อ่านหลาย Channel ในครั้งเดียว คืน `publications: [{ id, is_current }]`
4. `POST /media/channels/{id}/capture-request` ส่ง `capture_now` แล้วลองบน develop กับ Player จริง 1 ครั้ง
5. ตั้งรอบถ่ายต่อเครื่อง (super admin) เพิ่มค่านี้ใน `player-update/all-devices` และส่ง `poll_now` หลังบันทึก
6. `media_job_poll` คืน `capture_interval_seconds` ทุกทางออก (ตอนนี้มี 2 ทาง)

ก่อนแก้ `media_job_poll` ให้เริ่มจาก `pg_get_functiondef` ของจริง และเช็คว่าไม่มี PR อื่นแก้ฟังก์ชันนี้อยู่

## ThunderOne

- component ภาพตัวเดียว ใช้ร่วมกันทุกที่ (ภาพ, เวลา, ป้าย, ปุ่ม, กดขยาย)
- ชุด 1: `ChannelDetailPanel.tsx`, `ScreenRowItem.tsx` (ภาพต้องอยู่นอก `<button>` ของแถว), แผงของเครื่องในหน้าอัปเดต Player (`player-releases/device-panel.tsx`)
- ชุด 2: `NowPlayingTable.tsx`, `ProgramStatusCards.tsx`
- กติกาเลือกข้อความและป้าย แยกเป็นฟังก์ชันพร้อม `*.check.mts`

## Windows Player

- ถ่าย 3 กรณี ส่งได้ไม่เกิน 1 ภาพต่อ 30 วินาที รายละเอียดอยู่ใน ADR ข้อ 4–10
- **ห้ามถ่ายขณะหน้าต่างของ Player เอง เช่น Settings เปิดอยู่** เพราะหน้านั้นโชว์ Device Token และต้องปิดบังช่อง token ด้วย
- ไม่ใช้ค่า `Preview*` จาก config เดิม และเอาเพดาน 10 นาทีของรอบถ่ายออก

## สัญญาณปลุก Player บน develop

ทดสอบ 2026-12-23 กับ Player 1.1.1:

- ฝั่ง Core ใช้ได้: ตัวฟังที่เราเปิดเองบน develop ได้รับ `poll_now` ครบ 2 ครั้ง
- Player ไม่ได้รับเลย เพราะต่อช่องสัญญาณของ prod
- ยืนยันบนเครื่องจริง 2 รอบ: ตั้งค่าเป็น develop ตอนปิดแอป ค่ายังอยู่ พอเปิดแอปราว 2 วินาที `ServerUrl` และค่า Realtime
  ทั้งสองกลับเป็น prod ตัวที่น่าสงสัยคือ `ApplyProductionPlaybackSettings` ใน `SignagePlayer.dll` (ยังไม่ได้อ่านโค้ด)
- หน้า Settings แก้ได้แค่ `ServerUrl` และอยู่ได้จนกว่าจะเปิดแอปใหม่

Player รุ่นที่ส่งมาทดสอบงานนี้จึงต้องเป็น build ที่เก็บค่า develop ไว้ได้ ไม่อย่างนั้นทดสอบปุ่ม "ขอภาพใหม่" บน develop ไม่ได้
ส่วนภาพตามรอบและภาพตอน Program เริ่มไม่ใช้สัญญาณนี้

## ต้องให้ทีม Player ยืนยัน

- โค้ดที่ใช้อ้างอิงเป็นสำเนา 2026-12-01 ส่วน prod มีรุ่นถึง 1.2.2 ส่วนจับภาพยังเหมือนเดิมไหม
- การเปลี่ยน `capture_interval_seconds` ใน job poll ต้องไม่ทำให้สื่อที่เล่นอยู่เริ่มใหม่
- หน้าต่าง Player 1942×1222 ใหญ่กว่าจอจริง 1920×1200 (scale 125%) ภาพจึงมีแถบดำด้านขวา น่าจะเพราะโค้ดไม่หารด้วย scale (ตอนเล่น Layout ไม่เป็น) ให้ทีม Player ยืนยันกับเวอร์ชันปัจจุบัน
