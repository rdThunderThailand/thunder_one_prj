# แผน: ลดคำขอจากจอ และแสดงแถบ % ตอนจอโหลดไฟล์

| งาน | สถานะ | ที่ไหน | รออะไร |
|---|---|---|---|
| 1. [เซ็น URL ของไฟล์เป็นคำขอเดียวต่อ poll](https://app.clickup.com/t/14ynqxzrp0q) | 🔄 [Draft PR](https://github.com/rdThunderThailand/Thunder_Core/pull/705) เทสบนเครื่องผ่าน | Core (`player/jobs`) · Media Service รวมคำขออยู่แล้ว เหลือให้ตอบ error เมื่อเซ็นไม่ได้ | รีวิวและ merge |
| 2. ตกลง contract กับทีม Player | ⏸️ พัก: เขียน spec แล้ว ยังไม่ได้ส่ง | [spec](spec-download-progress-player-contract.md) · ADR 0141, 0144 | ทีม Player ยังไม่ว่าง (24 ธ.ค. 2026) แล้วค่อยตอบ 5 คำถามท้าย spec |
| 3. [ให้ `media_job_poll` ดูเฉพาะ Program ขององค์กรเดียวกับจอ](https://app.clickup.com/t/14ynqxzrp0r) | 🔄 [Draft PR](https://github.com/rdThunderThailand/Thunder_Core/pull/706) เทสบนเครื่องผ่าน | Core, migration | รีวิวและ merge แล้ว CI เอา migration ขึ้น develop |
| 4. [เซิร์ฟเวอร์รับ contract ใหม่](https://app.clickup.com/t/14ynqxzrp0t) | 🔄 playback ตอบ 400 อยู่ใน [Draft PR](https://github.com/rdThunderThailand/Thunder_Core/pull/706) · ⏸️ ที่เหลือพัก: ขนาดไฟล์ใน jobs, heartbeat ไปกับ jobs, เวลาส่งครั้งถัดไป, ความคืบหน้าให้หน้า Program | Core และ Media Service, migration | งาน 2 |
| 5. [เว็บแสดงแถบ % ในหน้า Program](https://app.clickup.com/t/14ynqxzr39f) | ⏸️ พัก | ThunderOne | งาน 4 อยู่บน develop |
| 6. Player รุ่นใหม่: [playback เป็นชุด](https://app.clickup.com/t/14ynqxzp6a6), [heartbeat ไปกับ jobs](https://app.clickup.com/t/14ynqxzp6a7) | ⏸️ พัก | ทีม Player | ทีม Player ว่าง, งาน 2 และควรลงจอ prod หลังงาน 4 |
| 7. [รวมคำถามสิทธิ์ที่ซ้อนกัน](https://app.clickup.com/t/14ynqxzrp0u) | 🔄 [Draft PR](https://github.com/rdThunderThailand/Thunder_Core/pull/707) เทสบนเครื่องผ่าน | Media Service | รีวิวและ merge |

**เทสแล้ว (24 ธ.ค. 2026):** ยิงผ่าน HTTP บนเครื่อง ทั้งกับฐานข้อมูลชั่วคราวและกับข้อมูลจริงของจอ MacBook บน develop ดูหัวข้อ "ผลบนเครื่อง"

**ยังไม่เทส:** ตัวที่ deploy แล้วบน develop, Staging และ prod

**ขั้นต่อไป:** รีวิวและ merge Draft PR ทั้งสามเข้า develop แล้ววัดซ้ำกับจอ MacBook (channel "M2 Smoke Channel" จอ "MacBook Pro 14")

ขึ้นทีละขั้น develop → Staging → prod ตอนนี้ Staging ยังไม่มี route ของ Player ใน Media Service ต้อง promote develop ก่อน ระหว่างนั้นจอบน Staging ยังเรียก Core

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
- Storage รับไม่เกิน 1,000 ไฟล์ต่อคำขอเซ็น Program ที่ใหญ่สุดบน prod มี 179 ไฟล์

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
