# แผน: ลดคำขอจากจอ และแสดงแถบ % ตอนจอโหลดไฟล์

| งาน | สถานะ | ที่ไหน | รออะไร |
|---|---|---|---|
| 1. [เซ็น URL ของไฟล์เป็นคำขอเดียวต่อ poll](https://app.clickup.com/t/14ynqxzrp0q) | 🔄 [develop](https://github.com/rdThunderThailand/Thunder_Core/pull/705) และ [Staging](https://github.com/rdThunderThailand/Thunder_Core/pull/704) แล้ว 24 ธ.ค. 2026 | Core (`player/jobs`) · Media Service รวมคำขออยู่แล้ว เหลือให้ตอบ error เมื่อเซ็นไม่ได้ | ขึ้น prod |
| 2. ตกลง contract กับทีม Player | ✅ ทีม Player ทำเสร็จและ push แล้ว 25 ธ.ค. 2026 ([Player 1.3.0](https://github.com/rdThunderThailand/Ads_Manager_WindowApp/commit/f8424c0)) ชื่อช่องและกติกาตรงกับ spec (อ่านจากโค้ด ยังไม่ได้ลองบนจอ) | [spec](spec-download-progress-player-contract.md) · ADR 0141, 0144 | - |
| 3. [ให้ `media_job_poll` ดูเฉพาะ Program ขององค์กรเดียวกับจอ](https://app.clickup.com/t/14ynqxzrp0r) | 🔄 [develop](https://github.com/rdThunderThailand/Thunder_Core/pull/706) และ [Staging](https://github.com/rdThunderThailand/Thunder_Core/pull/704) แล้ว 24 ธ.ค. 2026 migration ขึ้นแล้ว | Core, migration | ขึ้น prod |
| 4. [เซิร์ฟเวอร์รับ contract ใหม่](https://app.clickup.com/t/14ynqxzrp0t) | 🔄 playback ตอบ 400 บน [develop](https://github.com/rdThunderThailand/Thunder_Core/pull/706) และ [Staging](https://github.com/rdThunderThailand/Thunder_Core/pull/704) แล้ว · อีก 4 ข้ออยู่บน [develop](https://github.com/rdThunderThailand/Thunder_Core/pull/715) แล้ว 25 ธ.ค. 2026 เทสผ่าน HTTP บน develop แล้ว: ขนาดไฟล์ใน jobs, heartbeat ไปกับ jobs, เวลาส่งครั้งถัดไป, ความคืบหน้าให้หน้า Program · อยู่บน [Staging](https://github.com/rdThunderThailand/Thunder_Core/pull/720) แล้ว 25 ธ.ค. 2026 | Core และ Media Service, migration `20261225054531` | ขึ้น prod |
| 5. [เว็บแสดงแถบ % ในหน้า Program](https://app.clickup.com/t/14ynqxzr39f) | 🔄 อยู่บน [develop](https://github.com/rdThunderThailand/thunder_one_prj/pull/681) แล้ว 25 ธ.ค. 2026 ตาม[แบบที่ Art เคาะ](https://claude.ai/artifact/5oXpxZFQUYTrHfA5Cw2N5w) เทสบนเว็บ develop กับจอจำลอง 3 จอแล้ว · อยู่บน [Staging](https://github.com/rdThunderThailand/thunder_one_prj/pull/685) แล้ว แถบขึ้นกับจอจริง แต่หายตอนโหลดได้ 58% เพราะ Player เริ่มเล่นตั้งแต่ไฟล์แรก แก้ให้แถบอยู่จนครบแล้ว 25 ธ.ค. 2026 รอเทสซ้ำบน Staging | ThunderOne | เทสซ้ำกับ Staging Screen 04 · ขึ้น prod |
| 6. Player รุ่นใหม่: [playback เป็นชุด](https://app.clickup.com/t/14ynqxzp6a6), [heartbeat ไปกับ jobs](https://app.clickup.com/t/14ynqxzp6a7) | 🔄 Staging Screen 04 ใช้ Player 1.3.1 แล้ว 25 ธ.ค. 2026 คำขอลดจาก 70 เหลือ 6 ครั้งต่อ 5 นาที วัด 35 นาที ประวัติการเล่นครบ | ทีม Player | จอ prod ต้องรองาน 4 ขึ้น prod |
| 7. [รวมคำถามสิทธิ์ที่ซ้อนกัน](https://app.clickup.com/t/14ynqxzrp0u) | 🔄 [develop](https://github.com/rdThunderThailand/Thunder_Core/pull/707) และ [Staging](https://github.com/rdThunderThailand/Thunder_Core/pull/704) แล้ว 24 ธ.ค. 2026 | Media Service | ขึ้น prod |
| 8. [จอเปลี่ยน Program ให้ตรงเวลา](https://app.clickup.com/t/14ynqxzrq17) | 🔄 [develop](https://github.com/rdThunderThailand/Thunder_Core/pull/709) 24 ธ.ค. 2026 และ [Staging](https://github.com/rdThunderThailand/Thunder_Core/pull/711) 25 ธ.ค. 2026 migration ขึ้นแล้ว | Core, migration | ขึ้น prod |
| 9. [วิดีโอที่แปลงแล้วไม่ใหญ่เกินจำเป็น](https://app.clickup.com/t/14ynqxzrq18) | 🔄 [develop](https://github.com/rdThunderThailand/Thunder_Core/pull/710) 24 ธ.ค. 2026 และ [Staging](https://github.com/rdThunderThailand/Thunder_Core/pull/711) 25 ธ.ค. 2026 Art ดูบนจอจริงแล้วว่าชัดพอ | Media Worker, migration | ขึ้น prod |

**เทสแล้ว (24 ธ.ค. 2026):** ยิงผ่าน HTTP บนเครื่อง ทั้งกับฐานข้อมูลชั่วคราวและกับข้อมูลจริงของจอ MacBook บน develop ดูหัวข้อ "ผลบนเครื่อง" และวัดซ้ำบน develop หลัง merge ดูหัวข้อ "ผลบน develop" · เว็บ Staging และจอจริงบน Staging ดูหัวข้อ "ผลบน Staging รอบสอง"

**ยังไม่เทส:** prod ทั้งหมด, แถบ % ที่แก้แล้วกับจอจริง (งาน 5), จำนวนคำขอที่ลดลงบนเว็บ Staging จากงาน 7 และวิดีโอที่ภาพซับซ้อนมากบนจอจริง (งาน 9 ยังใหญ่กว่าต้นฉบับได้ 1–4%)

**ขั้นต่อไป (25 ธ.ค. 2026):** เอาแถบ % ที่แก้แล้ว (งาน 5) ขึ้น Staging → เทสซ้ำกับ Staging Screen 04 ส่วนงาน 1, 3, 4, 7, 8, 9 รอขึ้น prod ซึ่งพักไว้ตามที่ Art สั่ง 24 ธ.ค. 2026

ขึ้นทีละขั้น develop → Staging → prod ตั้งแต่ 24 ธ.ค. 2026 เวลา 18:02 น. ทั้งเว็บ Staging และจอ Staging Screen 04 เรียก gateway แล้ว gateway ส่งต่อไป Media Service

## เคาะแล้ว: คิว playback (24 ธ.ค. 2026)

รายละเอียดอยู่ใน [spec](spec-download-progress-player-contract.md#ชุดที่ส่งไม่ผ่าน) และ ADR 0144 ข้อ 1 กับ 6

| เรื่อง | กติกา | ทำไม |
|---|---|---|
| จำนวนคำขอต่อรอบ | ไม่เกิน 20 รวมครั้งที่แบ่งครึ่ง | สื่อเสีย 1 จาก 5 ชิ้นในลูป = 647 คำขอต่อ 500 รายการ เสียทั้งชุด = 999 คำขอ |
| ชุดที่ส่งไม่ผ่าน | พักไว้แล้วส่งชุดอื่นก่อน ไม่ทิ้ง ใช้ทั้งกรณี 5xx ครบ 3 รอบ และกรณีแบ่งครึ่งจนครบ 20 คำขอ | จำลองคิวเสียทั้งก้อน 10,000 รายการ: ถ้าไม่พัก รายการใหม่รอ 1,428 รอบ (ราว 5 วัน) ถ้าพักรอ 20 รอบ |
| ขนาดคิว | 50,000 รายการหรือ 7 วัน ถ้าเขียนต่อท้ายไฟล์ ไม่งั้น 10,000 | จอที่เล่นถี่ปิดเน็ตสุดสัปดาห์มี 31,500 รายการ |

**ส่งชุดเก่าทีหลังได้ไหม:** ได้ เทสกับฟังก์ชัน `media_playback_log` และ `playback_daily_rebuild` ตัวจริงบน Postgres ชั่วคราวในเครื่อง ส่ง 2, 3, 1 แล้วส่ง 1 ซ้ำ ได้ข้อมูลดิบและยอดรายวันตรงกับส่ง 1, 2, 3 (1,500 รายการ) ยังไม่ได้เทสผ่าน HTTP

**เวลาต่อคำขอ 500 รายการ (วัดผ่าน HTTP บน develop, 24 ธ.ค. 2026):** เพดาน 20 คำขอใช้ได้ แต่ไม่ควรเพิ่ม

| กรณี | เวลาที่ Player รอ | หมายเหตุ |
|---|---|---|
| 1 รายการ | 197 ms (Core), 129 ms (Media Service) | ค่ากลางจาก 7 ครั้ง |
| 500 รายการใหม่ | 1,046 ms (Core) | ยิงครั้งเดียว อยู่ใน DB 497 ms หรือราว 1 ms ต่อรายการ ส่งทีละรายการเฉลี่ย 7.3 ms |
| 499 รายการใหม่ + เสีย 1 (DB เขียนแล้วย้อนกลับ) | 525 ms (Core), 589 ms (Media Service) | ค่ากลางจาก 5 ครั้ง |
| 500 รายการเดิมส่งซ้ำ | 363 ms (Core), 301 ms (Media Service) | ค่ากลางจาก 7 ครั้ง อยู่ใน DB ราว 120 ms ไม่มีแถวเพิ่ม |
| 20 คำขอติดกัน (ส่งซ้ำ) | 9.5 วินาทีทั้งรอบ | ถ้าเป็นรายการใหม่ทั้งหมด คาดว่าราว 11 วินาที |
| 5 จอพร้อมกัน จอละ 499 รายการใหม่ | เสร็จใน 1.3 วินาที | ค่ากลาง 1,183 ms |
| 10 จอพร้อมกัน จอละ 499 รายการใหม่ | เสร็จใน 1.8–2.1 วินาที | ราว 5 คำขอต่อวินาที เริ่มต่อคิวกันแล้ว |

คำนวณจากราว 5 คำขอต่อวินาที เมื่อทั้ง 86 จอกลับมาพร้อมกัน

- ออฟไลน์ 6 ชั่วโมง: จอเฉลี่ย 172 คำขอ ราว 35 วินาที ถ้าเป็นจอที่เล่นถี่ทั้งหมด 516 คำขอ ราว 105 วินาที
- ทุกจอมีค้างเกิน 10,000 รายการ (ออฟไลน์ราว 4 วัน): 1,720 คำขอต่อรอบ ราว 340 วินาที เกินรอบ 5 นาทีเล็กน้อย DB จะทำงานเต็มตลอดช่วงนั้น

**ข้อจำกัด:** ตารางบน develop มีราว 124,000 แถว ส่วน prod มี 4.7 ล้านแถวบนเครื่องขนาดเดียวกัน (`shared_buffers` 256 MB) prod จึงอาจช้ากว่านี้ และยังไม่ได้วัดว่า jobs กับ heartbeat ช้าลงแค่ไหนระหว่างนั้น · การวัด 10 จอครั้งแรกเครื่องที่ใช้วัดต่อ Vercel ไม่ติด 1 ครั้ง วัดซ้ำ 2 ครั้งผ่านครบ ไม่รู้สาเหตุ · วัดซ้ำด้วย `.docs/media-traffic-http-test/playback-500.mjs` (อยู่ในเครื่อง ไม่อยู่ใน repo)

## ค่าตั้งต้น (24 ธ.ค. 2026)

วัดแบบอ่านอย่างเดียว ก่อนเริ่มแก้

### เวลาตอบต่อคำขอ (Vercel, 28 นาที ช่วง 14:02–14:30 น.)

| คำขอ | prod: Core, ราว 86 จอ | develop: Media Service, 1 จอ |
|---|---|---|
| jobs | 2,308 ครั้ง · p50 175 ms · p95 789 ms · CPU 53 ms | 30 ครั้ง · p50 195 ms · p95 1,010 ms · CPU 136 ms |
| heartbeat | 2,405 ครั้ง · p50 38 ms · p95 92 ms · CPU 12 ms | 29 ครั้ง · p50 26 ms · p95 89 ms · CPU 92 ms |
| playback | 6,558 ครั้ง · p50 40 ms · p95 98 ms · CPU 13 ms | 30 ครั้ง · p50 29 ms · p95 77 ms · CPU 115 ms |
| รวมต่อจอใน 5 นาที | ราว 23 ครั้ง | ราว 16 ครั้ง |

- Staging ไม่มีจอออนไลน์ในช่วงที่วัด จึงยังไม่มีค่าตั้งต้นของเวลาตอบ
- **อย่าเทียบ develop กับ prod ตรงๆ** develop มีจอเดียว function จึงต้องเริ่มใหม่บ่อยและ CPU ดูสูงกว่าจริง ให้เทียบที่เดิมก่อนและหลัง
- ทั้งวันที่ 24 ธ.ค. prod มี 421,661 คำขอ เฉลี่ยราว 21 ครั้งต่อจอใน 5 นาที

วัดจอ MacBook อีกครั้งก่อนเปิด PR (28 นาที ช่วง 14:58–15:26 น.) develop มีจอออนไลน์จอเดียว ตัวเลขทั้งหมดจึงเป็นของจอนี้

| คำขอ | จำนวน | p50 | p95 |
|---|---|---|---|
| jobs | 27 | 275 ms | 481 ms |
| heartbeat | 29 | 32 ms | 68 ms |
| playback | 30 | 24 ms | 53 ms |

### เวลาในฐานข้อมูล (`pg_stat_statements`)

| ฟังก์ชัน | prod | Staging | develop (ผ่าน Media Service) |
|---|---|---|---|
| `media_job_poll` | 25.6 ms (848,679 ครั้ง) | 10.7 ms (40,292 ครั้ง) | 8.5 ms (234 ครั้ง) |
| `media_playback_log` | 3.0 ms | 4.9 ms | 2.8 ms |
| `media_heartbeat` | 0.8 ms | 5.6 ms | 1.0 ms |

- prod นับตั้งแต่ 15 ธ.ค. ส่วน 195 วินาทีช่วงที่วัด `media_job_poll` ได้ 25.6 ms เท่ากัน และใช้ 52% ของเวลา DB ทั้งหมด
- คำขอเซ็น URL ไป Storage บน prod: 2,517,480 ครั้งต่อวัน เฉลี่ย 26 ครั้งต่อ poll

## ผลบนเครื่อง (24 ธ.ค. 2026)

| งาน | ก่อน | หลัง |
|---|---|---|
| 1 | Core เซ็น 26 คำขอต่อ poll | 1 คำขอ ข้อมูลที่ Player ได้เหมือนเดิม |
| 1 | จอ MacBook กับข้อมูล develop: 13 คำขอ เวลากลาง 532 ms | 1 คำขอ 190 ms ข้อมูลเหมือนเดิม |
| 1 | Storage ล่ม: ตอบ 200 พร้อม URL ว่างทุกไฟล์ | ตอบ 503 |
| 3 | `media_job_poll` อ่าน 1,832 blocks (11 องค์กร 301 Program) | 302 blocks |
| 4 | playback ของไฟล์ที่ไม่รู้จัก: 404 | 400 |
| 7 | หน้าเว็บ 8 คำขอพร้อมกัน: ถาม Core 8 ครั้ง | 1 ครั้ง ต่างผู้ใช้หรือต่างองค์กรไม่ปนกัน |

- ขนาดไฟล์ใน jobs เขียนและเทสแล้ว แต่ถอดออกจาก PR เพราะยังไม่มีใครใช้จนกว่า Player รุ่นใหม่จะมา ต้นทุนบน prod ราว 5 blocks ต่อไฟล์ อ่านจาก `storage.objects.metadata->>'size'` และต้องใส่ `ORDER BY created_at DESC LIMIT 1` เพราะ Storage บนคลาวด์เก็บได้หลายเวอร์ชันต่อชื่อ
- develop มี Program ที่ active ขององค์กรเดียว งาน 3 จึงจะไม่เห็นว่าเร็วขึ้นบน develop ให้ดูแค่ว่าจอเล่นได้ปกติ
- งาน 3 ไม่เปลี่ยนกติกา: ระบบปฏิเสธจอขององค์กรอื่นอยู่แล้ว ทั้งตอนสร้าง Channel และตอนเลือกจอ และไม่มีรายการข้ามองค์กรบน develop, Staging หรือ prod
- Storage รับไม่เกิน 1,000 ไฟล์ต่อคำขอเซ็น จอที่ใช้ไฟล์มากสุดบน prod ใช้ 47 ไฟล์ต่างกันต่อรอบ

## ผลบน develop (24 ธ.ค. 2026 หลัง merge)

จอ MacBook 10 นาทีหลัง deploy (15:44–15:54 น.) เล่นและส่ง playback ต่อเนื่อง ไม่มี error ใหม่

| คำขอ | ก่อน (28 นาที สองรอบ) | หลัง (10 นาที 11 ครั้ง) |
|---|---|---|
| jobs p50 | 195 และ 275 ms | 147 ms |
| jobs p95 | 1,010 และ 481 ms | 570 ms |
| heartbeat p50 | 26 และ 32 ms | 44 ms |
| playback p50 | 29 และ 24 ms | 29 ms |

- **สรุปได้แค่ว่าไม่ช้าลง** ตัวอย่างหลัง merge มี 11 ครั้ง และค่าก่อน merge สองรอบก็ต่างกันเองมาก
- `media_job_poll` ตอนการเชื่อมต่ออุ่นแล้ว: 528 blocks 5.9 ms (ค่าเฉลี่ยก่อน merge 585 blocks 8.6 ms) query ที่แก้ใช้แผนเดิมและอ่านเท่าเดิมบน develop (440 กับ 444 blocks) เพราะมีองค์กรเดียว
- ครั้งแรกของการเชื่อมต่อใหม่อ่าน 4,332 blocks 36 ms (วัดครั้งเดียว) น่าจะเป็นเหตุที่ค่าเฉลี่ยใน `pg_stat_statements` สูงขึ้นหลัง deploy
- คำถามสิทธิ์ เปิด 4 หน้าใน Media Workspace: Media Service รับ 34 คำขอ ถาม Core 17 ครั้ง (0.50 ต่อคำขอ เดิม 0.90) เปิดจาก dev server ในเครื่อง ซึ่ง React ส่งบางคำขอซ้ำ ผู้ใช้จริงอาจลดน้อยกว่านี้

## ผลบน Staging (24 ธ.ค. 2026 หลัง merge 16:17 น.)

| เรื่อง | ผล |
|---|---|
| migration | ครบ 15 ตัว ฟังก์ชัน 197 ตัวตรงกับไฟล์ทุกตัว |
| เทสฐานข้อมูลที่มากับ 15 migration | ผ่านทั้ง 13 ไฟล์ (รันแล้วย้อนกลับ ไม่ทิ้งข้อมูล) |
| jobs ของ 5 จอ ผ่าน Core, Media Service และ gateway | ตอบ 200 ครบ 15 ครั้ง งานที่จอได้เหมือนก่อน merge และโหลดไฟล์ตัวอย่างได้ |
| playback ของไฟล์ที่ไม่มีในองค์กร | ตอบ 400 ทั้งสามทาง |
| ไม่ login หรือ device token ผิด | ตอบ 401 |
| จอจริง Staging Screen 04 ผ่าน Media Service 15 นาที | jobs 15, heartbeat 15, playback 184 ครั้ง ตอบ 200 ทั้งหมด เล่นต่อเนื่อง ไม่มีคำขอไป Core |
| heartbeat ที่ `phase_error_ms` มีเศษ | ส่ง -12.4 ตอบ 200 บันทึกเป็น -12 |
| ข้อมูลผิดรูปแบบจากจอ | ตอบ 400 |
| ย้ายโฟลเดอร์ไปเจอชื่อซ้ำ (เว็บผ่าน Core) | ตอบ 409 แต่เว็บยังไม่บอกว่าชื่อซ้ำ เพราะตัวแก้ฝั่งเว็บยังอยู่ `dev` |
| หน้าเว็บ | เปิดได้ครบ 11 หน้า สร้างโฟลเดอร์ได้ ชื่อซ้ำตอบ 409 ถูกต้อง แต่ข้อความบนเว็บไม่บอกว่าชื่อซ้ำ (มีอยู่ก่อนแล้ว ไม่เกี่ยวกับงานนี้) |

เวลาตอบของ Staging Screen 04 (p50 / p95):

| คำขอ | เดิม ผ่าน Core Staging | ผ่าน Media Service |
|---|---|---|
| playback | 598 / 652 ms | 14 / 20 ms |
| heartbeat | 533 / 611 ms | 16 / 28 ms |
| jobs | 624 / 1,199 ms | 125 / 297 ms |

Core Staging ช้ากว่า Core prod มาก (heartbeat 533 กับ 38 ms) ยังไม่รู้สาเหตุ อย่าใช้ตารางนี้คาดผลบน prod

## ผลบน Staging รอบสอง (24–25 ธ.ค. 2026)

เว็บ Staging เปลี่ยน `CORE_API_URL` ให้เรียก gateway แล้ว อัปโหลดภาพและวิดีโอ สร้าง Playlist และส่ง Program ไปจอ Staging Screen 04 ผ่าน Media Service ได้ครบ

จอเปลี่ยน Program ช้ากว่าเวลาที่ตั้งกี่วินาที (Staging Screen 04):

| รอบ | เริ่ม Program ใหม่ | กลับไป Program เดิม |
|---|---|---|
| ก่อนแก้ | 37.9 | 41.8 |
| หลังแก้ รอบ A | 6.0 | 2.5 |
| หลังแก้ รอบ B | 3.5 | 4.4 |
| หลังแก้ รอบ C | 2.8 | 3.1 |

วิดีโอทดสอบที่แปลงแบบใหม่ (`cb-1080p30-v3`) เล็กลงจาก 6.0 เป็น 3.0 MB เล่นบนจอจริง 70 รอบไม่ล้มเหลว

**ที่เจอระหว่างเทส:** Program ที่เล่นรอบสุดท้ายจบแล้วแต่ยังไม่พ้นวันสิ้นสุด เว็บยังแสดงเป็น Scheduled ([การ์ด](https://app.clickup.com/t/14ynqxzrqya))

## ดูผลที่ไหน

| งาน | ตัวเลขที่ต้องเปลี่ยน | เป้า | เห็นผลที่ |
|---|---|---|---|
| 1 | คำขอเซ็น URL ต่อวัน | 2.52 ล้าน → ราว 0.1 ล้าน | prod เท่านั้น เพราะ Media Service บน develop รวมคำขออยู่แล้ว |
| 3 | `media_job_poll` เฉลี่ย | ต่ำกว่า 25.6 ms (ท่อนที่แก้ วัดกับ 20 จอ: 30.3 → 4.0 ms) | prod ชัดสุด เพราะมีหลายองค์กร |
| 4 | `media_job_poll` หลังเพิ่มขนาดไฟล์ | บน develop ไม่เกิน 8.5 ms + ราว 10 ms | develop, Staging |
| 6 | คำขอต่อจอใน 5 นาที | 16 → 6 บน develop · 23 → 6 บน prod | develop เห็นทันทีที่ลง Player ใหม่ |
| 7 | จำนวนครั้งที่ Media Service ถาม Core | ต่ำกว่า 434 ครั้งต่อชั่วโมง ที่คำขอเว็บราว 480 ครั้ง | develop |

## วิธีวัดซ้ำ

Vercel เก็บย้อนหลังแค่ 30 นาที ต้องวัดระหว่างที่จอเปิดอยู่ ใช้จอเดิมและ Program เดิม

```bash
vercel metrics vercel.function_invocation.function_duration_ms --aggregation p95 -p thunder-media --since 28m --group-by requestHostname --group-by requestPath --json
```

ใส่ `--scope <ทีมบน Vercel>` ถ้าเครื่องไม่ได้ตั้งทีมไว้ เปลี่ยน `--aggregation` เป็น `count` หรือ `p50` ได้ ส่วน prod ใช้ `-p thunder_core --group-by environment --group-by route`

```sql
set statement_timeout = '5s';
select substring(query from '(media_job_poll|media_heartbeat|media_playback_log)') fn, sum(calls) calls,
       round((sum(total_exec_time) / sum(calls))::numeric, 1) mean_ms
from extensions.pg_stat_statements
where query like 'WITH pgrst_source%' or query like 'SELECT media_core.media_%'
group by 1 order by 1;
```

- ค่าใน `pg_stat_statements` สะสม ให้รันสองครั้งแล้วเอาผลต่าง ห้าม reset
- บน prod ห้ามอ่าน `playback_logs` ทั้งตาราง และรันทีละคำสั่ง
